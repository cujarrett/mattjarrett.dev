// Two words, such as cosmic-taco or cosmic-taco-api, look like an ended Launchpad sandbox.
// A file of its own, because the site's security policy blocks scripts inside a page.
if (/^[a-z]+-[a-z]+(-api)?\.mattjarrett\.dev$/.test(location.hostname)) {
  document.documentElement.classList.add('sandbox')
  document.title = 'This Launchpad demo has expired | Matt Jarrett'
}
