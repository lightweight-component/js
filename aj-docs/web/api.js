export async function api(route, body, key, binary=false) {
  const url = new URL('/api/' + route, location.origin)
  if (key) url.searchParams.set('id', key)
  const res = await fetch(url, body === undefined ? {} :
    { method:'POST', headers:{'X-AJ-Docs':'1'}, body })
  if (!res.ok) throw Object.assign(Error(await res.text()), {status:res.status})
  return binary ? res.blob() : res.text()
}
