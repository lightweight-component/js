// Apply before styles load. Cookies survive the development server changing ports.
{
  const savedTheme = document.cookie.match(/(?:^|;\s*)aj_docs_theme=(dark|light)(?:;|$)/)?.[1]
  document.documentElement.dataset.theme = savedTheme ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
}
