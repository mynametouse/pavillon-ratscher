// A module that looks for the page's window while it is read (core/kern.js) finds one here. Import this before it: a test without a browser has none.
globalThis.window = globalThis.window || globalThis;
