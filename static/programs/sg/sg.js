// Runs sg.wasm, his C program, and sends each line it prints to the page.
onmessage = async ({data}) => {
  let line = '';
  const page = {
    put: (c) => { if (c === 10) { postMessage({line}); line = ''; } else line += String.fromCharCode(c); },
    ms: () => performance.now(),
  };
  try {
    const bytes = await (await fetch('sg.wasm')).arrayBuffer();
    const {position, depth, run, memory} = (await WebAssembly.instantiate(bytes, {page})).instance.exports;
    const write = (at, text) => new Uint8Array(memory.buffer).set([...text].map((c) => c.charCodeAt(0)).concat(0), at);
    write(position(), data.position);
    write(depth(), String(data.depth));
    run();
    postMessage({done: true});
  } catch (e) {
    postMessage({error: true});
  }
};
