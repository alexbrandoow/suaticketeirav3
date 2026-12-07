// Sincroniza as páginas e gera os endereços de seção para hospedagem estática.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const pages = ['index.htm', 'politica-de-cookies/index.htm', 'politica-de-privacidade/index.htm',
  'politica-de-reembolso/index.htm', 'termos-de-servico/index.htm'];

function prepare(checkOnly = false) {
  const stale = [];
  const sync = (target, content) => {
    if (fs.existsSync(target) && fs.readFileSync(target, 'utf8') === content) return;
    stale.push(path.relative(root, target));
    if (!checkOnly) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
    }
  };

  for (const page of pages) {
    const file = path.join(root, page);
    const source = fs.readFileSync(file, 'utf8');
    const versioned = source.replace(/\b(src|href)="([^"?#]+\.(?:js|css))(?:\?[^"#]*)?"/g, (match, attr, url) => {
      if (/^(?:[a-z]+:|\/\/)/i.test(url)) return match;
      const asset = path.resolve(path.dirname(file), decodeURIComponent(url));
      // Estavel entre checkout CRLF no Windows e LF no GitHub Pages.
      const content = fs.readFileSync(asset, 'utf8').replace(/\r\n/g, '\n');
      const hash = createHash('sha256').update(content).digest('hex').slice(0, 12);
      return `${attr}="${url}?v=${hash}"`;
    });
    sync(file, versioned);
    sync(file.replace(/\.htm$/, '.html'), versioned);

    if (page === 'index.htm') {
      const navigationScript = versioned.match(/<script src="(js\/navigation\.js[^"]*)"/)[1];
      const sections = new Set(Array.from(versioned.matchAll(/\bhref="([a-z][a-z\d-]*)" data-site-section\b/g), ([, slug]) => slug));
      for (const slug of sections) {
        sync(path.join(root, slug, 'index.html'), `<!DOCTYPE html>
<!-- Gerado por npm run prepare:site a partir de index.htm. -->
<html lang="pt-BR" data-section-entry="${slug}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; base-uri 'none'; object-src 'none'">
  <title>SuaTicketeira</title>
  <script src="../${navigationScript}" defer></script>
  <noscript><meta http-equiv="refresh" content="0; url=../#${slug}"></noscript>
</head>
<body>
  <a href="../#${slug}">Ir para a seção na SuaTicketeira</a>
</body>
</html>
`);
      }
    }
  }
  return stale;
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  const changed = prepare(check);
  if (check && changed.length) {
    console.error('Execute npm run prepare:site antes de publicar:', changed.join(', '));
    process.exitCode = 1;
  } else console.log(check ? 'Entradas e cache atualizados.' : `Site preparado: ${changed.length} arquivos atualizados.`);
}
module.exports = { root, pages, prepare };
