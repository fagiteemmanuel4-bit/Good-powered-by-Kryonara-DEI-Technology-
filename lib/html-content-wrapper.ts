export function htmlContentWrapper(
  code: string,
  name = "Untitled",
  pageId: string
) {
  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;")

  const safeCode = typeof code === "string" ? code : ""
  const sanitizedHtml = safeCode
    .replace(
      /<div([^>]*)class="([^"]*)\b(h-screen|min-h-screen|h-full)\b([^"]*)"([^>]*)>/i,
      '<div$1class="$2$4"$5>'
    )
    .replace(
      /<section([^>]*)class="([^"]*)\bmin-h-screen\b([^"]*)"([^>]*)>/gi,
      '<section$1class="$2$3"$4>'
    )

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${escapeHtml(name)}</title>

  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Playfair+Display:wght@400;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&family=Space+Grotesk:wght@300;400;500;600;700&display=swap" rel="stylesheet">

  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://code.iconify.design/iconify-icon/3.0.0/iconify-icon.min.js"></script>

  <style type="text/tailwindcss">
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {width:100%;min-height:100%;}
    #root {width:100%;min-height:100vh;}
    * {scrollbar-width:none;-ms-overflow-style:none;}
    *::-webkit-scrollbar {display:none;}

  </style>
</head>
<body>
  <div id="root">
    <div id="content" class="relative">
      ${sanitizedHtml}
    </div>
  </div>

  <script>
    (()=>{
      const pageId=${JSON.stringify(pageId)};
      const send=()=>{
        const r=document.getElementById('root')?.firstElementChild;
        const h=r?.className.match(/h-(screen|full)|min-h-screen/)?Math.max(900,innerHeight):Math.max(r?.scrollHeight||0,document.body.scrollHeight,900);
        parent.postMessage({type:'FRAME_HEIGHT',pageId:pageId,height:h},'*');
      };
      setTimeout(send,100);
      setTimeout(send,500);
    })();
  </script>
</body>
</html>`
}
