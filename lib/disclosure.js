// Keep the Windows bridge entry and its tools in the same selection.
const groups = new Map([
  ['windows', { hints: ['桌面', '截图', '鼠标', 'desktop'], names: ['windows_desktop', 'windows_mcp_doctor'] }],
  ['@schedule', { hints: ['定时', '提醒', '计划任务'], names: ['schedule_create', 'schedule_edit', 'schedule_list', 'schedule_view'] }],
  ['@workflow', { hints: ['工作流', '多代理编排'], names: ['workflow'] }],
  ['@plugin', { hints: ['插件管理', '插件'], names: ['plugin_manager'] }],
  ['@image', { hints: ['生图', '绘图', '图片生成', 'antigravity'], names: ['agy_image', 'agy_tool'] }],
  ['@codex', { hints: ['偏好设置', '订阅偏好'], names: ['codex_subscription_preferences'] }],
  ['@mail', { hints: ['mail', 'email', '邮件', '邮箱', '收件箱', '发信'], names: ['list', 'poll', 'read', 'reply', 'search', 'send'].map(n => `agentmail_${n}`) }],
  ['@connectors', { hints: ['connector', '连接器', '应用连接', 'chatgpt'], names: ['search', 'describe', 'call'].map(n => `chatgpt_connectors_${n}`) }]
])

export function nativeGroup(name) {
  for (const [serverName, group] of groups) if (group.names.includes(name)) return { serverName }
}

export function groupHints(serverName) {
  return groups.get(serverName)?.hints ?? []
}

const fold = value => String(value ?? '').normalize('NFKC').toLowerCase().trim()

export function selectTools(server, { query, names } = {}) {
  const prefix = `mcp__${server.serverName}__`
  const short = name => name.startsWith(prefix) ? name.slice(prefix.length) : name
  if (names !== undefined) {
    if (!Array.isArray(names) || !names.length || names.length > 8) throw new Error('names 需要 1–8 个工具名')
    const selected = names.map(n => server.toolNames.find(name => name === n || short(name) === n))
    if (selected.includes(undefined)) throw new Error('工具名不属于所选组，请检查 names')
    return new Set(selected)
  }
  if (server.serverName.startsWith('@')) return new Set(server.toolNames)
  const needle = fold(query)
  const exact = server.toolNames.find(name => name === query || short(name) === query)
  if (exact) return new Set([exact])
  const split = text => text.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  const ignored = new Set(['mcp', ...split(fold(server.serverName))])
  const terms = split(needle).filter(term => !ignored.has(term))
  const ranked = server.getCatalog().filter(t => !['windows_desktop', 'windows_mcp_doctor'].includes(t.name)).map(({ name, description }) => {
    const key = fold(short(name))
    const text = fold(description)
    const score = terms.reduce((sum, term) => sum + (key.includes(term) ? 10 : text.includes(term) ? 1 : 0), 0)
    return { name, score }
  }).sort((a, b) => b.score - a.score)
  const matches = ranked.filter(item => item.score > 0)
  if (!matches.length && server.toolNames.includes('windows_desktop')) return new Set(server.toolNames.filter(n => /__(Snapshot|Screenshot|Click|Type|Scroll|Shortcut|Move|WaitFor)$/.test(n)))
  if (!matches.length && terms.length && ranked.length > 8) throw new Error('没有匹配的工具，请改用英文关键词或 names')
  return new Set((matches.length ? matches : ranked).slice(0, 8).map(item => item.name))
}
