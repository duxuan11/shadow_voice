import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { useAuth } from '../context/auth-context'

const field = 'w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-400'
const primary = 'flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer'

export default function SceneEditor({ options, draft, doc, configured, onCancel, onSaved }) {
  const { authFetch } = useAuth()
  const [config, setConfig] = useState(draft?.config || {
    scene: '随机场景', custom: '', count: 3, lines: 10, level: '日常', type: '双人对话',
  })
  const [preview, setPreview] = useState(doc ? { groups: [doc] } : draft)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const update = (key, value) => setConfig({ ...config, [key]: value })

  function edit(index, key, value, line) {
    const groups = preview.groups.slice()
    const group = { ...groups[index] }
    if (line === undefined) group[key] = value
    else group.sentences = group.sentences.map((s, i) => i === line ? { ...s, [key]: value } : s)
    groups[index] = group
    setPreview({ ...preview, groups })
  }

  async function submit(generate) {
    if (generate && preview && !window.confirm('重新生成成功后会替换当前草稿，继续？')) return
    const group = preview?.groups[0]
    if (doc && group.sentences.some((s, i) => s.en !== doc.sentences[i].en || s.cn !== doc.sentences[i].cn)
      && !window.confirm('修改中英文会清空本条练习进度，继续？')) return
    setError('')
    setBusy(generate ? '正在生成双语内容…' : '正在保存…')
    try {
      const path = doc ? doc.id : generate ? 'generate' : 'save-scenes'
      const payload = doc ? { title: group.title, sentences: group.sentences }
        : generate ? config : { id: preview.id, groups: preview.groups }
      const res = await authFetch('/texts/' + path, { method: doc ? 'PUT' : 'POST', body: JSON.stringify(payload) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw Error(data.error || '请求失败，请稍后重试')
      if (generate) setPreview(data.draft)
      else onSaved(doc?.id || data.ids[0])
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy('')
    }
  }

  return (
    <fieldset disabled={!!busy} className="space-y-3 min-w-0 text-xs text-slate-600">
      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-bold text-slate-800">{doc ? '编辑情景练习' : 'AI 生成情景对话'}</h2>
          <button onClick={onCancel} className="cursor-pointer">返回列表</button>
        </div>
        {!doc && <form className="space-y-3" onSubmit={e => { e.preventDefault(); submit(true) }}>
          <label className="block">生活场景
            <select className={field} value={config.scene} onChange={e => update('scene', e.target.value)}>
              {Object.keys(options.scenes).map(name => <option key={name}>{name}</option>)}
            </select>
          </label>
          {config.scene === '自定义场景'
            ? <input required maxLength={300} className={field} aria-label="场景描述" placeholder="例如，和家人商量周末去哪里野餐" value={config.custom} onChange={e => update('custom', e.target.value)} />
            : <p>{options.scenes[config.scene]}</p>}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[['count', '对话组数', 5], ['lines', '每组句数', 20]].map(([key, label, max]) =>
              <label key={key}>{label}<input type="number" required min={key === 'lines' && config.type === '双人对话' ? 2 : 1} max={max} value={config[key]} className={field} onChange={e => update(key, e.target.value === '' ? '' : Number(e.target.value))} /></label>)}
            <label>英语难度<select className={field} value={config.level} onChange={e => update('level', e.target.value)}>
              {Object.entries(options.levels).map(([name, level]) => <option key={name} value={name}>{name} · {level}</option>)}
            </select></label>
            <label>内容类型<select className={field} value={config.type} onChange={e => update('type', e.target.value)}>
              {options.types.map(name => <option key={name}>{name}</option>)}
            </select></label>
          </div>
          <div className="flex gap-3 items-center">
            <button disabled={!configured || config.count * config.lines > 60} className={primary}><Sparkles size={14} />{preview ? '重新生成' : '生成预览'}</button>
            <span>{configured ? '每次最多 60 句' : 'AI 未配置，仍可保存草稿'}</span>
          </div>
        </form>}
      </section>
      {preview && <>
        {!doc && <p>当前草稿 · {preview.config.scene} · {preview.config.type} · {preview.config.level}。可直接修改，离开前请保存修改。</p>}
        {preview.groups.map((group, index) => (
          <section key={index} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
            <label className="block font-bold">第 {index + 1} 组 · 标题
              <input className={field} maxLength={100} value={group.title} onChange={e => edit(index, 'title', e.target.value)} />
            </label>
            {group.sentences.map((line, i) => (
              <div key={i} className="flex gap-2 pt-3 border-t border-slate-100">
                <span className="pt-2 font-bold text-indigo-500 w-8 shrink-0">{i+1} {line.section}</span>
                <div className="flex-1 min-w-0 space-y-1">
                  {['en', 'cn', 'note'].map((key, k) => (
                    <label key={key} className="flex items-center gap-2">
                      <span className="shrink-0">{['英文','中文','解析'][k]}</span>
                      <textarea className={field} rows={1} style={{ fieldSizing: 'content' }} maxLength={k === 2 ? 200 : 300} value={line[key]} onChange={e => edit(index, key, e.target.value, i)} />
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}
      </>}
      {(busy || preview || error) && <div className="sticky bottom-2 flex flex-wrap items-center gap-3 bg-white border border-slate-200 rounded-xl p-3 shadow-sm">
        {error && <p role="alert" className="text-rose-600 w-full">{error}</p>}
        {busy ? <span role="status">{busy}</span> : preview &&
          <button className={primary} onClick={() => submit(false)}>{doc ? '保存修改' : '保存全部并练习第一组'}</button>}
        <button className="cursor-pointer" onClick={onCancel}>返回列表</button>
      </div>}
    </fieldset>
  )
}
