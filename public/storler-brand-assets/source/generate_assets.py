from PIL import Image
import numpy as np, os, base64
from pathlib import Path
REFERENCE = Path("storler-original-reference.png")
OUT = Path("storler_brand_assets_corrected")
def svg_embed(png, label):
    data=base64.b64encode(Path(png).read_bytes()).decode()
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" role="img" aria-label="{label}"><image width="1024" height="1024" href="data:image/png;base64,{data}"/></svg>'
src=Image.open(REFERENCE).convert("RGB")
(OUT/"png").mkdir(parents=True,exist_ok=True); (OUT/"svg").mkdir(parents=True,exist_ok=True)
icon=src.crop((100,100,1436,1436)).resize((1024,1024),Image.Resampling.LANCZOS)
icon.save(OUT/"png/storler-icon-1024.png")
for s in [512,256,192,180,128,64,48,32,16]:
    icon.resize((s,s),Image.Resampling.LANCZOS).save(OUT/f"png/storler-icon-{s}.png")
crop=src.crop((300,240,1230,1270)).convert("RGBA")
a=np.array(crop); rgb=a[:,:,:3].astype(np.int16)
lum=.2126*rgb[:,:,0]+.7152*rgb[:,:,1]+.0722*rgb[:,:,2]
chroma=rgb.max(axis=2)-rgb.min(axis=2)
alpha=np.clip((lum-42)/(70-42)*255,0,255)
a[:,:,3]=alpha.astype("uint8"); mark=Image.fromarray(a,"RGBA"); mark=mark.crop(mark.getbbox())
side=max(mark.size); square=Image.new("RGBA",(side,side)); square.alpha_composite(mark,((side-mark.width)//2,(side-mark.height)//2))
square=square.resize((1024,1024),Image.Resampling.LANCZOS); square.save(OUT/"png/storler-symbol-1024.png")
for s in [512,256,192,180,128,64,48,32,16]:
    square.resize((s,s),Image.Resampling.LANCZOS).save(OUT/f"png/storler-symbol-{s}.png")
(OUT/"svg/storler-icon.svg").write_text(svg_embed(OUT/"png/storler-icon-1024.png","Storler official app icon"))
(OUT/"svg/storler-symbol.svg").write_text(svg_embed(OUT/"png/storler-symbol-1024.png","Storler official S symbol"))
square.save(OUT/"png/favicon.ico",sizes=[(16,16),(32,32),(48,48),(64,64),(128,128),(256,256)])
