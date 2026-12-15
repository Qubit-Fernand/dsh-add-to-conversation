window.__ModuleLoader__.load({
	id: 'dsh-add-to-conversation',
	factory: (require) => {
		var module = { exports: {} }
		var exports = module.exports
		Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
		const React = require('react')
		const h = React.createElement

		/** Package name; also the Client module id. */
		const PACKAGE = 'dsh-add-to-conversation'
		/** Locale namespace owned by this plugin. */
		const NS = 'addToConversation'
		/** UserText node kind and text-interaction cell this plugin claims. */
		const QUOTE = 'quote'

		/** Bound translator, replaced in apply() with the locale service dictionary. */
		let boundTranslate = null

		// ── styles ───────────────────────────────────────────────────────────────
		// Every color is a theme alias, so light and dark themes both resolve here.

		const CSS = [
			'.atc-pill{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px 0 10px;',
			'border:1px solid var(--dsw-alias-border-l2);border-radius:999px;',
			'background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);',
			'font:inherit;font-size:13px;line-height:18px;cursor:pointer;',
			'box-shadow:0 6px 20px rgba(0,0,0,.16);',
			'transition:background-color .12s ease,transform .12s ease}',
			'.atc-pill:hover{background:var(--dsw-alias-bg-layer-2)}',
			'.atc-pill:active{transform:scale(.97)}',
			'.atc-pill:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
			'.atc-pill svg{flex:none;opacity:.75}',

			'.atc-quote{display:block;box-sizing:border-box;margin:8px 0;padding:6px 12px;',
			'border-left:2px solid var(--dsw-alias-brand-primary);border-radius:2px 8px 8px 2px;',
			'background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);',
			'white-space:pre-wrap;overflow-wrap:anywhere}',

			// Sits in `conversation.input.dock`, above the composer card and
			// aligned to its width. The composer seat is already sticky, so
			// this rides with it instead of growing the bottom dock.
			'.atc-rail{box-sizing:border-box;width:calc(100% - 2 * var(--dsh-composer-side-clearance, 16px));',
			'max-width:var(--dsh-composer-card-max-width, 100%);margin:0 auto;padding:6px 10px;',
			'border:1px solid var(--dsw-alias-border-l1);border-radius:10px;',
			'background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);',
			'font-size:12.5px;line-height:18px}',
			'.atc-head{display:flex;align-items:center;gap:6px;width:100%;padding:2px 0;',
			'border:0;background:none;color:inherit;font:inherit;cursor:pointer;text-align:left}',
			'.atc-head:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:6px}',
			'.atc-chev{flex:none;display:inline-flex;transition:transform .15s ease}',
			'.atc-chev[data-open="true"]{transform:rotate(90deg)}',
			'.atc-count{color:var(--dsw-alias-label-primary);font-weight:600}',
			'.atc-hint{margin-left:auto;color:var(--dsw-alias-label-secondary);opacity:.75}',
			'.atc-list{list-style:none;margin:4px 0 0;padding:0;display:flex;flex-direction:column;gap:4px}',
			'.atc-item{display:flex;align-items:flex-start;gap:7px;padding:4px 6px;border-radius:7px;',
			'background:var(--dsw-alias-bg-layer-2)}',
			'.atc-index{flex:none;min-width:16px;height:16px;margin-top:1px;border-radius:5px;',
			'border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);',
			'color:var(--dsw-alias-label-secondary);font-size:11px;line-height:14px;text-align:center}',
			'.atc-text{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;',
			'color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}',
		].join('')

		function installStyles() {
			if (typeof document === 'undefined') return () => {}
			const tagId = PACKAGE + '/styles.css'
			const existing = document.querySelector('style[data-plugin-css="' + tagId + '"]')
			if (existing !== null) return () => {}
			const tag = document.createElement('style')
			tag.dataset.plugin = PACKAGE
			tag.dataset.pluginCss = tagId
			tag.textContent = CSS
			document.head.appendChild(tag)
			return () => {
				tag.remove()
			}
		}

		// ── copy ─────────────────────────────────────────────────────────────────

		const zh = {
			'add': '添加到对话',
			'countOne': '{n} 条注释',
			'countMany': '{n} 条注释',
			'hint': '随消息发送',
			'insertFailed': '当前输入框不可编辑',
		}
		const en = {
			'add': 'Add to conversation',
			'countOne': '{n} annotation',
			'countMany': '{n} annotations',
			'hint': 'sent with your message',
			'insertFailed': 'The composer is not editable right now',
		}

		function translateOf(props) {
			if (typeof props.t === 'function') return props.t
			const bound = boundTranslate
			if (bound === null) return (key) => key
			return (key) => {
				const value = bound(key)
				return typeof value === 'string' ? value : key
			}
		}

		// ── quote text ───────────────────────────────────────────────────────────

		/** Drop one blockquote marker per explicitly quoted line. */
		function quoteTextOf(text) {
			return text.replace(/\r\n?/gu, '\n').replace(/^ {0,3}>[ \t]?/gmu, '')
		}

		/** Ordered nonblank blockquote spans of a complete message text. */
		function quoteRanges(text) {
			const ranges = []
			for (const match of text.matchAll(/^ {0,3}>[^\r\n]*(?:\r?\n {0,3}>[^\r\n]*)*/gmu)) {
				if (quoteTextOf(match[0]).trim() !== '') {
					ranges.push({ start: match.index, end: match.index + match[0].length })
				}
			}
			return ranges
		}

		/** The excerpts currently carried by a draft, in document order. */
		function draftQuotes(draft) {
			const quotes = []
			if (typeof draft !== 'string' || draft === '') return quotes
			for (const range of quoteRanges(draft)) {
				const text = quoteTextOf(draft.slice(range.start, range.end)).trim()
				if (text !== '') quotes.push(text)
			}
			return quotes
		}

		/** Blockquotes become one atomic quote node; paragraph gaps between them collapse. */
		const quoteRule = {
			id: QUOTE,
			order: -10,
			match(text, from) {
				for (const range of quoteRanges(text)) {
					for (const start of [range.start - 2, range.start, range.end]) {
						if (start < from) continue
						if (start === range.start) {
							return {
								id: QUOTE,
								start,
								end: range.end,
								data: { text: quoteTextOf(text.slice(start, range.end)) },
							}
						}
						if (text.slice(start, start + 2) === '\n\n') {
							return {
								id: 'text',
								start,
								end: start + 2,
								data: { text: '\n\n', display: ' ' },
							}
						}
					}
				}
			},
		}

		// ── shared helpers ───────────────────────────────────────────────────────

		function useDraft(useInput) {
			return useInput((state) => (state !== null && state !== undefined && typeof state.draft === 'string' ? state.draft : ''))
		}

		function sessionWritable(session) {
			if (session === null || session === undefined) return false
			if (session.removed) return false
			const subagent = session.subagent
			if (subagent === null || subagent === undefined) return true
			return subagent.address !== null && subagent.address !== undefined
				&& subagent.address.mode === 'continuable'
		}

		function glyph(path, size) {
			return h(
				'svg',
				{
					viewBox: '0 0 16 16',
					width: size,
					height: size,
					fill: 'none',
					stroke: 'currentColor',
					strokeWidth: 1.5,
					strokeLinecap: 'round',
					strokeLinejoin: 'round',
					'aria-hidden': true,
				},
				h('path', { d: path }),
			)
		}

		// ── transcript text: quote presentation ──────────────────────────────────

		function QuotedText(props) {
			const node = props.node
			const text = node !== null && node !== undefined && node.data !== null && node.data !== undefined
				&& typeof node.data.text === 'string' ? node.data.text : ''
			return h('span', { className: 'atc-quote', title: text }, text)
		}

		// ── floating action over a transcript selection ───────────────────────────

		function AddToConversation(props) {
			const dismiss = props.dismiss
			const readText = props.readText
			const clearSelection = props.clearSelection
			const inputActions = props.inputActions
			const useSession = props.useSession
			const writable = useSession((session) => sessionWritable(session))
			const translate = translateOf(props)

			React.useEffect(() => {
				if (!writable) dismiss()
			}, [writable, dismiss])

			if (!writable) return null
			const label = translate('add')
			return h(
				'button',
				{
					type: 'button',
					className: 'atc-pill',
					title: label,
					'aria-label': label,
					onPointerDown: (event) => {
						event.preventDefault()
					},
					onClick: () => {
						const text = typeof readText === 'function' ? readText() : null
						if (text === null || text === undefined || text.trim() === '') {
							dismiss()
							return
						}
						// `insertQuote` is the editor's atomic QuoteNode entry. It rejects
						// a non-plain phase or a blocked/non-writable composer, and those
						// refusals must not be bypassed with a text rewrite.
						const inserted = inputActions !== null && inputActions !== undefined
							&& typeof inputActions.insertQuote === 'function'
							&& inputActions.insertQuote(text)
						if (!inserted) {
							dismiss()
							return
						}
						clearSelection()
						dismiss()
					},
				},
				glyph('M8 3.5v9M3.5 8h9', 14),
				h('span', null, label),
			)
		}

		// ── annotation rail above the composer ───────────────────────────────────

		function AnnotationRail(props) {
			const draft = useDraft(props.useInput)
			const quotes = React.useMemo(() => draftQuotes(draft), [draft])
			const [open, setOpen] = React.useState(false)
			React.useEffect(() => {
				if (quotes.length === 0) setOpen(false)
			}, [quotes.length])
			const translate = translateOf(props)
			if (quotes.length === 0) return null
			const count = quotes.length
			const heading = (count === 1 ? translate('countOne') : translate('countMany')).replace('{n}', String(count))
			return h(
				'div',
				{ className: 'atc-rail' },
				h(
					'button',
					{
						type: 'button',
						className: 'atc-head',
						'aria-expanded': open,
						onClick: () => {
							setOpen((value) => !value)
						},
					},
					h('span', { className: 'atc-chev', 'data-open': open ? 'true' : 'false' }, glyph('M6 4l4 4-4 4', 12)),
					h('span', { className: 'atc-count' }, heading),
					h('span', { className: 'atc-hint' }, translate('hint')),
				),
				open
					? h(
						'ul',
						{ className: 'atc-list' },
						quotes.map((text, index) => h(
							'li',
							{ className: 'atc-item', key: String(index) },
							h('span', { className: 'atc-index' }, String(index + 1)),
							h('span', { className: 'atc-text', title: text }, text),
						)),
					)
					: null,
			)
		}

		// ── plugin ───────────────────────────────────────────────────────────────

		const name = PACKAGE
		const inject = ['slots', 'locale', 'sessions', 'uiConversation']

		function apply(ctx) {
			ctx.effect(() => {
				const bound = ctx.locale.bind(NS)
				boundTranslate = bound
				return () => {
					boundTranslate = null
				}
			}, 'add-to-conversation: translator')

			ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'add-to-conversation: dictionaries')
			ctx.effect(() => installStyles(), 'add-to-conversation: styles')

			ctx.effect(() => ctx.uiConversation.userText.register(quoteRule), 'add-to-conversation: quote text rule')

			ctx.effect(() => ctx.uiConversation.interactions.register({
				id: QUOTE,
				onInteraction(request) {
					if (request.trigger !== 'selection') return
					if (request.readText() === null) return
					const binding = ctx.sessions.binding(request.sessionId)
					if (binding === undefined) return
					if (!sessionWritable(binding.session.getSnapshot())) return
					request.open()
				},
			}), 'add-to-conversation: selection admission')

			ctx.slots.inject('conversation.chat.text-interaction', () => ctx.slots.register({
				name: 'conversation.chat.text-interaction',
				key: QUOTE,
				locale: NS,
			}, AddToConversation))

			ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
				name: 'conversation.user.text.node',
				key: QUOTE,
				priority: 100,
			}, QuotedText))

			ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
				name: 'conversation.input.dock',
				id: 'annotation-rail',
				order: 30,
				locale: NS,
			}, AnnotationRail))
		}

		exports.apply = apply
		exports.inject = inject
		exports.name = name
		return module.exports
	},
})
