(function () {
  var repo = 'asallem94/aiide'
  var button = document.getElementById('aiide-download')
  var osName = document.getElementById('aiide-download-os')
  var others = document.querySelectorAll('#aiide-other a')
  if (!button || !osName) return

  var releases = 'https://github.com/' + repo + '/releases/latest'
  var current = detect()
  osName.textContent = current.label

  function detect() {
    var ua = navigator.userAgent || ''
    var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ''
    if (/Win/i.test(platform) || /Windows/i.test(ua)) return { id: 'win', label: 'Windows' }
    if (/Linux/i.test(platform) || /Linux/i.test(ua)) return { id: 'linux', label: 'Linux' }
    if (/Mac|iPhone|iPad/i.test(platform) || /Mac OS X/i.test(ua)) return { id: 'mac', label: 'macOS' }
    return { id: 'mac', label: 'macOS' }
  }

  function matching(assets, pattern) {
    for (var i = 0; i < assets.length; i += 1) {
      if (pattern.test(assets[i].name)) return assets[i]
    }
    return null
  }

  function macAsset(assets, arch) {
    var dmgs = []
    for (var i = 0; i < assets.length; i += 1) {
      if (/\.dmg$/i.test(assets[i].name)) dmgs.push(assets[i])
    }
    if (arch === 'arm') return matching(dmgs, /arm64/i) || dmgs[0] || null
    if (arch === 'x64') return matching(dmgs, /x64/i) || dmgs[0] || null
    return dmgs[0] || null
  }

  function pick(assets, os, arch) {
    if (os === 'win') return matching(assets, /\.exe$/i)
    if (os === 'linux') return matching(assets, /\.AppImage$/i) || matching(assets, /\.deb$/i)
    return macAsset(assets, arch)
  }

  function hrefFor(asset) {
    return asset ? asset.browser_download_url : releases
  }

  function apply(assets, arch) {
    button.href = hrefFor(pick(assets, current.id, arch))
    for (var i = 0; i < others.length; i += 1) {
      var os = others[i].getAttribute('data-os')
      others[i].href = hrefFor(pick(assets, os, os === 'mac' ? arch : 'x64'))
    }
  }

  function load(arch) {
    fetch('https://api.github.com/repos/' + repo + '/releases/latest', {
      headers: { Accept: 'application/vnd.github+json' },
    }).then(function (response) {
      if (!response.ok) throw new Error('no release')
      return response.json()
    }).then(function (release) {
      apply(release.assets || [], arch)
    }).catch(function () {
      button.href = releases
    })
  }

  if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
    navigator.userAgentData.getHighEntropyValues(['architecture', 'platform']).then(function (info) {
      var arch = /arm/i.test(info.architecture || '') ? 'arm' : 'x64'
      var platform = info.platform || ''
      if (/Windows/i.test(platform)) current = { id: 'win', label: 'Windows' }
      else if (/Linux|Chrome OS/i.test(platform)) current = { id: 'linux', label: 'Linux' }
      else if (/mac/i.test(platform)) current = { id: 'mac', label: 'macOS' }
      osName.textContent = current.label
      load(arch)
    }).catch(function () { load('') })
    return
  }
  load('')
})()
