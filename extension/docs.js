"use strict";

// Shared only with reader.js in Chrome's isolated extension world.
const captureDocs = (() => {
  let releaseScroll;
  function keepPlace(editor, frame) {
    releaseScroll?.();
    if (!editor) return;
    const {scrollTop, scrollLeft} = editor;
    const controller = new AbortController();
    const options = {capture:true, passive:true, signal:controller.signal};
    const restore = () => {
      if (editor.scrollTop !== scrollTop) editor.scrollTop = scrollTop;
      if (editor.scrollLeft !== scrollLeft) editor.scrollLeft = scrollLeft;
    };
    // Docs schedules a scroll to the selection endpoint even when the selection
    // is already collapsed. Yield immediately to the next real user gesture.
    const release = () => {
      controller.abort();
      clearTimeout(timer);
      releaseScroll = null;
    };
    const timer = setTimeout(release, 750);
    releaseScroll = release;
    editor.addEventListener("scroll", restore, options);
    for (const event of ["pointerdown","wheel","touchstart","keydown"]) {
      for (const target of [window, frame]) {
        target.addEventListener(event, e => { if (e.isTrusted) release(); }, options);
      }
    }
    requestAnimationFrame(() => { if (!controller.signal.aborted) restore(); });
  }

  function capture(whole = false) {
    const iframe = document.querySelector("iframe.docs-texteventtarget-iframe");
    const doc = iframe?.contentDocument;
    const win = doc?.defaultView;
    const target = doc?.querySelector('[role="textbox"][contenteditable], [contenteditable="true"]');
    if (!target || !win) throw new Error("Click in a Google Doc and try again after it finishes loading.");
    if (document.activeElement !== iframe || doc.activeElement !== target) {
      target.focus({preventScroll:true});
    }

    // Google Docs draws text on canvas. Ask the editor to populate an in-memory
    // transfer for its own selection. Never access the system clipboard.
    function copy() {
      const data = new win.DataTransfer();
      const event = new win.ClipboardEvent("copy", {
        clipboardData:data, bubbles:true, cancelable:true
      });
      target.dispatchEvent(event);
      return {text:data.getData("text/plain"), handled:event.defaultPrevented};
    }
    function key(key, keyCode, extend = false) {
      const options = {
        key, code:key, keyCode, which:keyCode, bubbles:true, cancelable:true,
        ctrlKey:extend, shiftKey:extend
      };
      for (const type of ["keydown","keyup"]) {
        target.dispatchEvent(new win.KeyboardEvent(type, options));
      }
    }

    if (whole) {
      // Explicit whole-tab action. Docs collapses an all-text selection to the start.
      keepPlace(document.querySelector(".kix-appview-editor"), win);
      let all;
      try {
        for (const type of ["keydown","keyup"]) target.dispatchEvent(new win.KeyboardEvent(type,
          {key:"a",code:"KeyA",keyCode:65,which:65,ctrlKey:true,bubbles:true,cancelable:true}));
        all = copy();
      } finally {
        if (all?.text || doc.getSelection()?.isCollapsed === false) key("ArrowLeft",37);
      }
      if (!all.text) throw new Error("Docs could not copy this manuscript.");
      return {text:all.text,kind:"Whole tab"};
    }
    const current = copy();
    if (current.text) return {text:current.text, kind:"Selection"};
    if (current.handled || doc.getSelection()?.isCollapsed === false) {
      throw new Error("Docs did not allow copying this selection. Check its sharing settings.");
    }

    // Complete selection, capture and collapse in one task. Never move an empty
    // selection back a character when already at the end of the document.
    keepPlace(document.querySelector(".kix-appview-editor"), win);
    let tail;
    try {
      key("End", 35, true);
      tail = copy();
    } finally {
      if (tail?.text || doc.getSelection()?.isCollapsed === false) key("ArrowLeft", 37);
    }
    if (!tail.text) throw new Error("No text returned. Check your cursor position and whether this document allows copying.");
    return {text:tail.text, kind:"From cursor"};
  }
  return capture;
})();
