"""Offline CPU inference for the pinned Odyssey 2024 WavLM multi-attribute checkpoint."""
import json, os, sys
from pathlib import Path
os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", CUDA_VISIBLE_DEVICES="", HF_HUB_DISABLE_TELEMETRY="1")
import torch
import torch.nn.functional as F
from safetensors.torch import load_file
from transformers import WavLMConfig, WavLMModel
import numpy as np
from scipy.signal import resample_poly
import soundfile as sf

torch.set_num_threads(min(6,max(1,(os.cpu_count() or 4)//2)))


class Listener:
    def __init__(self,weights):
        cfg=WavLMConfig(hidden_size=1024,num_hidden_layers=24,num_attention_heads=16,intermediate_size=4096,
                        feat_extract_norm="layer",do_stable_layer_norm=True,conv_kernel=(10,3,3,3,3,2,2),
                        conv_stride=(5,2,2,2,2,2,2),conv_bias=False,num_buckets=320,max_bucket_distance=800)
        with torch.device("meta"):
            self.net=WavLMModel(cfg)
        self.head={}
        params={}
        for key,t in load_file(str(weights),device="cpu").items():
            if key.startswith("ssl_model."):
                k=key[10:].replace(".weight_g",".parametrizations.weight.original0").replace(".weight_v",".parametrizations.weight.original1")
                params[k]=t
            else:self.head[key]=t
        self.net.load_state_dict(params,strict=True,assign=True)
        self.net.eval()

    def pool(self,x):
        def linear(z,k):return F.linear(z,self.head[k+".weight"],self.head[k+".bias"])
        att=torch.tanh(linear(x,"pool_model.sap_linear"))@self.head["pool_model.attention"]
        weights=att.softmax(dim=0)
        avg=(weights*x).sum(0)
        dev=((weights*x.square()).sum(0)-avg.square()).clamp_min(1e-5).sqrt()
        h=linear(torch.cat((avg,dev)),"ser_model.fc.0.0")
        h=F.layer_norm(h,(1024,),self.head["ser_model.fc.0.1.weight"],self.head["ser_model.fc.0.1.bias"])
        return linear(h.relu(),"ser_model.out.0").clamp(0,1)

    @torch.inference_mode()
    def measure(self,path):
        data,rate=sf.read(path,dtype="float32",always_2d=True)
        if not .24<=len(data)/rate<=61:raise ValueError("Choose 0.25 to 60 seconds of speech.")
        y=resample_poly(data.mean(1),16000,rate)
        if np.max(np.abs(y))<.001:raise ValueError("No audible speech.")
        x=torch.from_numpy((y+.00008278621631819787)/.08485610250852)
        count=max(1,int(np.ceil(len(x)/192000)))
        vectors=[];curve=[]
        for i,piece in enumerate(torch.tensor_split(x,count)):
            frames=self.net(piece[None,:]).last_hidden_state[0]
            vectors.append(self.pool(frames))
            n=min(8,max(1,int(len(piece)/16000+.45)))
            # Contextual frame windows are trajectory estimates, not independent labels.
            for j in range(n):
                center=(j+.5)*len(frames)/n
                width=max(32,len(frames)*.64/n)
                section=frames[max(0,int(center-width)):int(center+width+.5)]
                curve.append([round((i+(j+.5)/n)/count,4),*self.pool(section).tolist()])
        result=torch.stack(vectors).mean(0)
        return {"vad":result.tolist(),"trajectory":curve,"seconds":round(len(x)/16000,3)}


if __name__=="__main__":
    listener=Listener(Path(sys.argv[1]))
    for line in sys.stdin.buffer:
        try:
            response=listener.measure(json.loads(line))
            encoded=json.dumps(response,allow_nan=False)
        except Exception as exc:encoded=json.dumps({"error":str(exc)[:160]})
        print(encoded,flush=True)
