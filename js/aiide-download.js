(function () {
  var installers = {
    'mac-arm64': { label: 'macOS Apple silicon', pattern: /arm64\.dmg$/i },
    'mac-x64': { label: 'macOS Intel', pattern: /x64\.dmg$/i },
    'win': { label: 'Windows', pattern: /\.exe$/i },
    'linux-appimage': { label: 'Linux', pattern: /\.AppImage$/i },
    'linux-deb': { label: 'Linux', pattern: /\.deb$/i },
  }

  var apps = [
    { repo: 'asallem94/aiide', button: 'aiide-download', osName: 'aiide-download-os', list: 'aiide-installers' },
    { repo: 'asallem94/aiide3d', button: 'aiide3d-download', osName: 'aiide3d-download-os', list: 'aiide3d-installers' },
  ].map(function (app) {
    app.buttonEl = document.getElementById(app.button)
    app.osEl = document.getElementById(app.osName)
    app.links = document.querySelectorAll('#' + app.list + ' a')
    return app
  }).filter(function (app) {
    return app.buttonEl && app.osEl && app.links.length
  })

  if (!apps.length) return

  var current = detect()

  function detect() {
    var ua = navigator.userAgent || ''
    var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ''
    if (/Win/i.test(platform) || /Windows/i.test(ua)) return { id: 'win', label: 'Windows' }
    if (/Linux/i.test(platform) || /Linux/i.test(ua)) return { id: 'linux-appimage', label: 'Linux' }
    if (/Mac|iPhone|iPad/i.test(platform) || /Mac OS X/i.test(ua)) return { id: 'mac-arm64', label: 'macOS' }
    return { id: 'mac-arm64', label: 'macOS' }
  }

  function assetFor(assets, id) {
    var pattern = installers[id].pattern
    for (var i = 0; i < assets.length; i += 1) {
      if (pattern.test(assets[i].name)) return assets[i]
    }
    return null
  }

  function apply(app, assets) {
    for (var i = 0; i < app.links.length; i += 1) {
      var id = app.links[i].getAttribute('data-installer')
      var asset = assetFor(assets, id)
      if (asset) app.links[i].href = asset.browser_download_url
    }
    var chosen = assetFor(assets, current.id)
    if (chosen) app.buttonEl.href = chosen.browser_download_url
  }

  function show(app) {
    app.osEl.textContent = current.label
    var chosen = document.querySelector('#' + app.list + ' a[data-installer="' + current.id + '"]')
    if (chosen) app.buttonEl.href = chosen.href
  }

  function load(app) {
    fetch('https://api.github.com/repos/' + app.repo + '/releases/latest', {
      headers: { Accept: 'application/vnd.github+json' },
    }).then(function (response) {
      if (!response.ok) throw new Error('no release')
      return response.json()
    }).then(function (release) {
      apply(app, release.assets || [])
    }).catch(function () {
      show(app)
    })
  }

  function refresh() {
    apps.forEach(show)
  }

  function loadAll() {
    apps.forEach(load)
  }

  refresh()

  if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
    navigator.userAgentData.getHighEntropyValues(['architecture', 'platform']).then(function (info) {
      var platform = info.platform || ''
      var arm = /arm/i.test(info.architecture || '')
      if (/Windows/i.test(platform)) current = { id: 'win', label: 'Windows' }
      else if (/Linux|Chrome OS/i.test(platform)) current = { id: 'linux-appimage', label: 'Linux' }
      else if (/mac/i.test(platform)) current = arm
        ? { id: 'mac-arm64', label: 'macOS Apple silicon' }
        : { id: 'mac-x64', label: 'macOS Intel' }
      refresh()
      loadAll()
    }).catch(loadAll)
    return
  }

  if (current.id === 'mac-arm64' && /Intel|x86_64|x64/i.test(navigator.platform || navigator.userAgent || '')) {
    current = { id: 'mac-x64', label: 'macOS Intel' }
    refresh()
  }
  loadAll()
})()
