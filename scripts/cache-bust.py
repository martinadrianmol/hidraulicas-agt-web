"""Añade ?v=<hash> a styles.css y main.js en index.html para que los navegadores no usen versiones viejas en caché.
Uso: python3 scripts_bust.py   (ejecutar después de cambiar CSS o JS)"""
import hashlib, re
def h(path): return hashlib.md5(open(path, 'rb').read()).hexdigest()[:8]
s = open('index.html').read()
s = re.sub(r'assets/css/styles\.css(\?v=\w+)?', f'assets/css/styles.css?v={h("assets/css/styles.css")}', s)
s = re.sub(r'assets/js/main\.js(\?v=\w+)?', f'assets/js/main.js?v={h("assets/js/main.js")}', s)
open('index.html', 'w').write(s)
print(re.findall(r'assets/(?:css/styles\.css|js/main\.js)\?v=\w+', s))
