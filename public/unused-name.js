// Two words, such as cosmic-taco or cosmic-taco-api, look like an ended Launchpad sandbox.
// A file of its own, because the site's security policy blocks scripts inside a page.
if (/^[a-z]+-[a-z]+(-api)?\.mattjarrett\.dev$/.test(location.hostname)) {
  document.documentElement.classList.add('sandbox')
  document.title = 'This Launchpad demo has expired | Matt Jarrett'
}

// The page names what the visitor asked for. Odd or long addresses keep the words "this page".
document.addEventListener('DOMContentLoaded', () => {
  const wanted = location.hostname === 'mattjarrett.dev' ? location.pathname : location.hostname
  if (/^[\w./-]{2,40}$/.test(wanted)) document.getElementById('wanted').textContent = wanted
})
