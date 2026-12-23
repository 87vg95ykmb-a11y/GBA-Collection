#!/usr/bin/env python3
"""Stage pinned browser OCR and translation runtimes (not neural MT weights)."""
import sys, subprocess
from pathlib import Path
root=Path(sys.argv[1])/'translation-assets'
cdn='https://cdn.jsdelivr.net/npm/'
src={
 'tesseract/tesseract.min.js':cdn+'tesseract.js@5.1.1/dist/tesseract.min.js',
 'tesseract/worker.min.js':cdn+'tesseract.js@5.1.1/dist/worker.min.js',
 'tesseract/tesseract-core-simd-lstm.wasm.js':cdn+'tesseract.js-core@5.0.0/tesseract-core-simd-lstm.wasm.js',
 'tesseract/tesseract-core-lstm.wasm.js':cdn+'tesseract.js-core@5.0.0/tesseract-core-lstm.wasm.js',
 'tesseract/eng.traineddata':'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0/eng.traineddata',
 'tesseract/accurate/jpn.traineddata':'https://raw.githubusercontent.com/tesseract-ocr/tessdata_best/4.1.0/jpn.traineddata',
 'tesseract/jpn.traineddata':'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0/jpn.traineddata',
 'transformers/transformers.min.js':cdn+'@xenova/transformers@2.17.2/dist/transformers.min.js',
 'transformers/ort-wasm.wasm':cdn+'@xenova/transformers@2.17.2/dist/ort-wasm.wasm',
 'transformers/ort-wasm-simd.wasm':cdn+'@xenova/transformers@2.17.2/dist/ort-wasm-simd.wasm',
}
for name,url in src.items():
    dest=root/name
    dest.parent.mkdir(parents=True,exist_ok=True)
    subprocess.run(['curl','--fail','--location','--silent','--show-error','--retry','3','--connect-timeout','20','--max-time','180','-o',str(dest),url],check=True)
    if dest.stat().st_size<1000:raise ValueError('Resource unexpectedly small: '+name)
    if dest.suffix=='.wasm' and dest.read_bytes()[:4]!=b'\0asm':raise ValueError('Invalid WASM: '+name)
    print(name,dest.stat().st_size)

