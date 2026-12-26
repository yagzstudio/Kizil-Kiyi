import base64, os, re, shutil

html_path = "Kızıl Kıyı.html"
glb_path = "1.glb" if os.path.exists("1.glb") else os.path.join("src", "1.glb")

if not os.path.exists(glb_path):
    raise FileNotFoundError("1.glb bulunamadı! Scripti Kızıl Kıyı.html ile aynı klasöre koy.")

b64 = base64.b64encode(open(glb_path, "rb").read()).decode("ascii")
html = open(html_path, "r", encoding="utf-8").read()

pattern = re.compile(r'((?:window\.)?heroData\s*=\s*)(["\'`])[A-Za-z0-9+/=\s]+\2')
if not pattern.search(html):
    raise RuntimeError("Kızıl Kıyı.html içinde heroData bulunamadı!")

shutil.copy2(html_path, html_path + ".bak")
new_html = pattern.sub(lambda m: f'{m.group(1)}{m.group(2)}{b64}{m.group(2)}', html, count=1)
open(html_path, "w", encoding="utf-8").write(new_html)

print("TAMAM! Yeni 1.glb gömüldü.")
print("poseGlb HTML içinde var mı?:", "poseGlb" in new_html)