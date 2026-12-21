"""Run the FSRCNN x2 network offline on catalog tiles and model views."""
from pathlib import Path
import sys
sys.path.insert(0, 'tools/sr4')
import cv2
cv2.setNumThreads(3)
engine=cv2.dnn_superres.DnnSuperResImpl_create()
engine.readModel('tools/FSRCNN_x2.pb')
engine.setModel('fsrcnn',2)
for source, dest, ext in [('tools/tiles','tools/high','png'),('public/looks','public/hd','webp')]:
    Path(dest).mkdir(parents=True,exist_ok=True)
    for i,path in enumerate(sorted(Path(source).glob('*.'+ext))):
        output=Path(dest,path.name)
        if output.exists() and output.stat().st_mtime>path.stat().st_mtime:continue
        result=engine.upsample(cv2.imread(str(path)))
        if not cv2.imwrite(str(output),result,[cv2.IMWRITE_WEBP_QUALITY,96] if ext=='webp' else []):
            raise RuntimeError(path)
        if i%50==0:print(path,result.shape,flush=True)

