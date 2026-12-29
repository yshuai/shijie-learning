// The APK and file: version work without a service worker. Only an explicit
// choice in the hosted web UI enables an offline copy in this browser.
const OfflineStudy = (() => {
  const hosted = location.protocol === 'https:' || location.protocol === 'http:'
  const scope = new URL('./', location.href).href
  const script = new URL('study-worker.js', scope).href
  const prefix = 'shijie-offline/' + scope + '/'
  const releases = 'https://github.com/yshuai/shijie-learning/releases/'
  const download = releases + 'download/v' + shijieVersion + '/shijie-' + shijieVersion
  const apk = download + '-android.apk'
  const enabled = hosted && window.isSecureContext && 'serviceWorker' in navigator && 'caches' in window
  let busy = false,
    pending = ''
  if (hosted) {
    for (const [rel, href] of [
      ['manifest', 'manifest.webmanifest'],
      ['apple-touch-icon', 'pwa/icon-180.png'],
    ]) {
      const el = document.createElement('link')
      el.rel = rel
      el.href = href
      document.head.append(el)
    }
  }
  function view() {
    if (enabled) queueMicrotask(() => update('inspect'))
    const offline = enabled
      ? `<p>保存约 11 MB 的课程、数独研习室和 TypeScript 检查器，断网后仍可从这个网址进入。学习记录只留在本机。</p>
      <p role="status" id="acCacheStatus">正在检查离线副本…</p>
      <div class="acActions"><button class="btn primary" type="button" id="acCacheSave" disabled>保存离线课程</button>
      <button class="btn text" type="button" id="acCacheRemove" hidden>移除离线副本</button></div>`
      : hosted
        ? '<p>当前浏览器无法保存网页副本。请通过 HTTPS 在系统浏览器打开，或完整解压离线网页包。</p>'
        : '<p>你已在使用本机文件。保留同目录的 review.html 和 vendor 文件夹就能离线学习。</p>'
    return `<div class="acSplit acDownload">
      <div class="acStack"><section class="acPaper">
      <h2>在这台设备上离线学习</h2>${offline}
      <a class="btn text" href="${download}-web.zip" rel="noreferrer">下载离线网页包 ${icon('down', 16)}</a>
      </section>
      <section class="acPaper"><h2>放到主屏幕</h2>
      <h3>iPhone 和 iPad</h3>
      <p>在 Safari 中打开<a class="acInline" href="https://yshuai.github.io/shijie-learning/#academy" rel="noreferrer">在线课程</a>，从共享菜单选择「添加到主屏幕」。首次从新图标打开时请保持联网，回到这里确认离线副本已保存。</p>
      <h3>安卓浏览器与电脑</h3>
      <p>在支持的浏览器菜单中选择「安装应用」或「添加到主屏幕」。也可以把课程首页加入书签。</p>
      <small>浏览器可能清理缓存，主屏幕应用的存储也可能独立。换设备或清理数据前，请备份档案。</small>
      <a class="btn outline" href="#academy/settings">档案与计划 ${icon('right', 16)}</a>
      </section></div>
      <aside class="acPaper acAndroid">${logo}<h2>拾阶 · Android</h2>
      <p>支持 Android 7.0 及以上。无需登录，安装后可离线使用。</p>
      <a class="btn primary" href="${apk}" rel="noreferrer">${icon('down')}下载 APK · v${shijieVersion}</a>
      <img src="${shijieDownloadQR}" width="172" height="172" alt="扫描二维码打开下方 GitHub 下载页">
      <small>用手机扫描，打开 GitHub 下载页</small>
      <a class="btn text" href="${releases}latest" rel="noopener noreferrer" target="_blank">所有版本与校验值 ${icon('right', 16)}</a>
      </aside></div>`
  }

  function paint(message, removable, ready = false) {
    pending = message
    const el = document.getElementById('acCacheStatus')
    if (!el) return
    el.textContent = message
    const save = document.getElementById('acCacheSave')
    const remove = document.getElementById('acCacheRemove')
    save.textContent = ready ? '检查更新' : '保存离线课程'
    save.disabled = remove.disabled = busy
    remove.hidden = !removable
  }
  function activate(worker) {
    if (!worker) throw new Error('No worker')
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => finish(false), 120000)
      function finish(ok) {
        clearTimeout(timeout)
        worker.removeEventListener('statechange', check)
        if (ok) resolve(worker)
        else reject(new Error('Worker activation failed'))
      }
      function check() {
        if (worker.state === 'activated') finish(true)
        else if (worker.state === 'redundant') finish(false)
      }
      worker.addEventListener('statechange', check)
      check()
    })
  }
  function message(worker, operation) {
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel()
      const timeout = setTimeout(() => finish(null), operation === 'repair' ? 120000 : 6000)
      function finish(result) {
        clearTimeout(timeout)
        channel.port1.close()
        if (result && !result.error) resolve(result)
        else reject(new Error('Cache unavailable'))
      }
      channel.port1.onmessage = (e) => finish(e.data)
      worker.postMessage('shijie-' + operation, [channel.port2])
    })
  }
  async function update(action) {
    if (busy) {
      paint(pending, false)
      return
    }
    busy = true
    let registered = false,
      ready = false,
      notice = ''
    paint(
      {
        inspect: '正在检查离线副本…',
        save: '正在联网检查并保存课程，请保持此页打开。',
        remove: '正在移除离线副本…',
      }[action],
      false,
    )
    try {
      let reg = await navigator.serviceWorker.getRegistration(scope)
      if (reg && reg.scope !== scope) reg = null
      const previous = reg && (reg.installing || reg.waiting || reg.active)
      if (previous && previous.scriptURL !== script) {
        notice = '此网址正在使用其他离线应用，可改用网页压缩包。'
        return
      }
      registered = !!reg
      if (action === 'remove') {
        if (reg) await reg.unregister()
        for (const name of await caches.keys()) if (name.startsWith(prefix)) await caches.delete(name)
        registered = false
        notice = '已移除离线副本，学习档案保留。下次打开网页需要联网。'
        return
      }
      if (action === 'save') {
        if (reg && !reg.installing) await reg.update()
        else if (!reg)
          reg = await navigator.serviceWorker.register(script, { scope, updateViaCache: 'none' })
      }
      if (!reg) {
        notice = '尚未保存。保存后可断网刷新，检查课程能否打开。'
        return
      }
      const worker = await activate(reg.installing || reg.waiting || reg.active)
      registered = true
      let result = await message(worker, 'status')
      if (!result.ready && action === 'save') result = await message(worker, 'repair')
      ready = result.ready
      notice = ready ? '已保存，可以离线学习。' : '离线副本不完整，请联网后重新保存。'
    } catch {
      notice =
        action === 'remove'
          ? '移除未完成，请刷新后重试。'
          : '未能完成离线检查，请确认网络与浏览器存储空间后重试。'
    } finally {
      busy = false
      paint(notice, registered, ready)
    }
  }
  document.addEventListener('click', (evt) => {
    if (!enabled) return
    if (evt.target.closest('#acCacheSave')) update('save')
    if (evt.target.closest('#acCacheRemove')) {
      dialog(
        '移除这台设备上的离线副本？',
        '<p>移除后下次打开网页需要联网。学习档案和下载过的 APK 会保留。</p><div class="end"><button type="button" class="btn outline" data-school="cancel">取消</button><button type="button" class="btn danger" id="acCacheConfirm">确认移除</button></div>',
      )
    }
    if (evt.target.closest('#acCacheConfirm')) {
      closeModal()
      update('remove')
    }
  })
  return { view }
})()
