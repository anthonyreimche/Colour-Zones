//#region src/spline.ts
var e = Object.freeze({
	cubic: 0,
	centripetal: 1,
	monotone: 2
}), t = 1.1920928955078125e-7, n = (e) => e < 0 ? 0 : e > 1 ? 1 : e;
function r(e, t, n) {
	let r = e.length, i = Array(r).fill(0);
	if (r === 1) return i;
	for (let n = 1; n < r - 1; n++) i[n] = (t[n + 1] - t[n - 1]) / (e[n + 1] - e[n - 1]);
	return n ? (i[0] = (t[1] - t[r - 1]) / (e[1] - e[r - 1] + 1), i[r - 1] = (t[0] - t[r - 2]) / (e[0] - e[r - 2] + 1)) : (i[0] = (t[1] - t[0]) / (e[1] - e[0]), i[r - 1] = (t[r - 1] - t[r - 2]) / (e[r - 1] - e[r - 2])), i;
}
function i(e, n) {
	let r = e.length, i = Array(r).fill(0);
	if (r === 1) return i;
	let a = [];
	for (let t = 0; t < r - 1; t++) a.push((n[t + 1] - n[t]) / (e[t + 1] - e[t]));
	i[0] = a[0];
	for (let e = 1; e < r - 1; e++) i[e] = a[e - 1] * a[e] <= 0 ? 0 : (a[e - 1] + a[e]) / 2;
	i[r - 1] = a[r - 2];
	for (let e = 0; e < r - 1; e++) if (Math.abs(a[e]) < t) i[e] = 0, i[e + 1] = 0;
	else {
		let t = i[e] / a[e], n = i[e + 1] / a[e], r = t * t + n * n;
		r > 9 && (i[e] = 3 * t * a[e] / Math.sqrt(r), i[e + 1] = 3 * n * a[e] / Math.sqrt(r));
	}
	return i;
}
function a(e, t) {
	let n = e.length, r = Array(n).fill(0);
	if (n === 1) return r;
	let i = [], a = [];
	for (let r = 0; r < n - 1; r++) i.push(e[r + 1] - e[r]), a.push((t[r + 1] - t[r]) / (e[r + 1] - e[r]));
	i.push(e[0] - e[n - 1] + 1), a.push((t[0] - t[n - 1]) / (e[0] - e[n - 1] + 1));
	let o = (e, t, n, r) => {
		if (e * t > 0) {
			let i = (n + 2 * r) / (3 * (n + r));
			return e * t / (i * t + (1 - i) * e);
		}
		return 0;
	};
	r[0] = o(a[n - 1], a[0], i[n - 1], i[0]);
	for (let e = 1; e < n; e++) r[e] = o(a[e - 1], a[e], i[e - 1], i[e]);
	return r;
}
function o(e, t, n) {
	let r = e.length, i = Array(r).fill(0);
	if (r === 1) return i;
	let a = [], o = [];
	for (let n = 0; n < r - 1; n++) a.push(e[n + 1] - e[n]), o.push(t[n + 1] - t[n]);
	n && (a.push(e[0] - e[r - 1] + 1), o.push(t[0] - t[r - 1]));
	let u = Array(r).fill(0), d = Array(r).fill(0), f = Array(r).fill(0), p = Array(r).fill(0);
	for (let e = 1; e < r - 1; e++) u[e] = a[e - 1] / 6, d[e] = (a[e - 1] + a[e]) / 3, f[e] = a[e] / 6, p[e] = o[e] / a[e] - o[e - 1] / a[e - 1];
	n ? (d[0] = (a[r - 1] + a[0]) / 3, d[r - 1] = (a[r - 2] + a[r - 1]) / 3, p[0] = o[0] / a[0] - o[r - 1] / a[r - 1], p[r - 1] = o[r - 1] / a[r - 1] - o[r - 2] / a[r - 2], r > 2 ? (f[0] = a[0] / 6, u[r - 1] = a[r - 2] / 6, c(u, d, f, a[r - 1] / 6, p)) : l(d, (a[0] + a[1]) / 6, p)) : (d[0] = 1, d[r - 1] = 1, s(u, d, f, p));
	let m = 0;
	for (let e = 0; e < r - 1; e++) m = o[e] / a[e] - a[e] / 6 * (p[e + 1] - p[e]), i[e] = -a[e] * p[e] / 2 + m;
	return i[r - 1] = n ? a[r - 2] * p[r - 1] / 2 + m : m, i;
}
function s(e, t, n, r) {
	let i = t.length;
	for (let r = 0; r + 1 < i; r++) e[r + 1] /= t[r], t[r + 1] -= e[r + 1] * n[r];
	for (let t = 1; t < i; t++) r[t] -= e[t] * r[t - 1];
	for (let e = i - 1; e >= 0; e--) e + 1 < i && (r[e] -= n[e] * r[e + 1]), r[e] /= t[e];
}
function c(e, t, n, r, i) {
	let a = t.length, o = Array(a).fill(0), s = Array(a).fill(0);
	o[0] = r, o[a - 2] = n[a - 2], s[0] = r, s[a - 2] = e[a - 1];
	let c = t[a - 1];
	for (let r = 0; r + 1 < a; r++) {
		let i = t[r];
		if (r + 1 < a - 1) {
			let s = e[r + 1] / i;
			e[r + 1] = s, t[r + 1] -= s * n[r], o[r + 1] -= s * o[r], r + 1 === a - 2 && (n[a - 2] = o[a - 2]);
		}
		let l = s[r] / i;
		s[r] = l, r + 1 < a - 1 && (s[r + 1] -= l * n[r]), c -= l * o[r];
	}
	for (let t = 1; t < a - 1; t++) i[t] -= e[t] * i[t - 1];
	for (let e = 0; e < a - 1; e++) i[a - 1] -= s[e] * i[e];
	i[a - 1] /= c;
	for (let e = a - 2; e >= 0; e--) e + 1 < a - 1 && (i[e] -= n[e] * i[e + 1]), i[e] -= o[e] * i[a - 1], i[e] /= t[e];
}
function l(e, t, n) {
	let r = t / e[0], i = e[1] - r * t;
	n[1] -= r * n[0], n[1] /= i, n[0] = (n[0] - t * n[1]) / e[0];
}
function u(t, n, s) {
	let c = t.map((e) => ({
		x: e.x,
		y: e.y
	}));
	s && (c = c.map((e) => ({
		x: (e.x % 1 + 1) % 1,
		y: e.y
	})), c.sort((e, t) => e.x - t.x));
	let l = c.map((e) => e.x), u = c.map((e) => e.y);
	return {
		x: l,
		y: u,
		dy: n === e.cubic ? o(l, u, s) : n === e.monotone ? s ? a(l, u) : i(l, u) : r(l, u, s)
	};
}
function d({ x: e, y: t, dy: r }, i) {
	let a = e.length;
	return a === 1 ? () => t[0] : (o) => {
		let s = o, c = 0, l = 0, u = 0;
		if (i) s %= 1, s < e[0] && (s += 1), c = f(e, s), c = c > 0 ? c - 1 : a - 1, l = c + 1 < a ? c + 1 : 0, u = l > c ? e[l] - e[c] : e[l] - (e[c] - 1);
		else {
			if (s = Math.min(Math.max(s, e[0]), e[a - 1]), s <= e[0]) return n(t[0]);
			if (s >= e[a - 1]) return n(t[a - 1]);
			c = Math.min(f(e, s) - 1, a - 2), l = c + 1, u = e[l] - e[c];
		}
		let d = (s - e[c]) / u, p = d * d, m = p * d, h = 2 * m - 3 * p + 1, g = m - 2 * p + d, _ = -2 * m + 3 * p, v = m - p;
		return n(h * t[c] + g * u * r[c] + _ * t[l] + v * u * r[l]);
	};
}
function f(e, t) {
	let n = 0;
	for (; n < e.length && e[n] <= t;) n++;
	return n;
}
//#endregion
//#region src/model.ts
var p = Object.freeze({
	lightness: 0,
	chroma: 1,
	hue: 2
}), m = [
	p.lightness,
	p.chroma,
	p.hue
], h = Object.freeze({
	smooth: 0,
	strong: 1
});
function g(e) {
	return e === p.hue ? [{
		x: .25,
		y: .5
	}, {
		x: .75,
		y: .5
	}] : [{
		x: 0,
		y: .5
	}, {
		x: 1,
		y: .5
	}];
}
function _(t) {
	return {
		interpolation: e.centripetal,
		nodes: g(t)
	};
}
function v(e) {
	return {
		selectBy: e,
		mode: h.smooth,
		strength: 0,
		curves: [
			_(e),
			_(e),
			_(e)
		]
	};
}
function y(e) {
	for (let t of e.curves) {
		for (let e of t.nodes) Object.freeze(e);
		Object.freeze(t.nodes), Object.freeze(t);
	}
	return Object.freeze(e.curves), Object.freeze(e);
}
var b = y(v(p.hue));
function x(e, t, n) {
	let r = [...e.curves];
	return r[t] = n, {
		...e,
		curves: r
	};
}
var S = (e) => e.curves.every((e) => e.nodes.every((e) => e.y === .5)), C = (e, t) => e + (e - .5) * (t / 100), w = (e) => e < 0 ? 0 : e > 1 ? 1 : e, T = 65536 / 65535;
function E(e, t) {
	let n = e.curves[t];
	return u(n.nodes.map((t) => ({
		x: t.x,
		y: C(t.y, e.strength)
	})), n.interpolation, e.selectBy === p.hue);
}
function D(e, t) {
	let n = d(E(e, t), e.selectBy === p.hue);
	return (e) => w(n(e));
}
var O = 2 * Math.PI;
function ee(e, t) {
	let n = Math.atan2(t, e);
	return n > 0 ? n / O : 1 - Math.abs(n) / O;
}
function k(e) {
	return e < .04045 ? e / 12.92 : ((e + .055) / 1.055) ** 2.4;
}
function A(e) {
	let t = Math.abs(e);
	return Math.sign(e) * (t < .0031308 ? t * 12.92 : 1.055 * t ** (1 / 2.4) - .055);
}
var j = [
	.9642,
	1,
	.8249
], M = [
	.4360747,
	.3850649,
	.1430804,
	.2225045,
	.7168786,
	.0606169,
	.0139322,
	.0971045,
	.7141733
];
function te(e) {
	let [t, n, r, i, a, o, s, c, l] = e, u = a * l - o * c, d = -(i * l - o * s), f = i * c - a * s, p = t * u + n * d + r * f;
	return [
		u / p,
		-(n * l - r * c) / p,
		(n * o - r * a) / p,
		d / p,
		(t * l - r * s) / p,
		-(t * o - r * i) / p,
		f / p,
		-(t * c - n * s) / p,
		(t * a - n * i) / p
	];
}
var N = te(M), ne = 216 / 24389, P = 24389 / 27, F = Math.cbrt(ne);
function re(e, t) {
	return [
		e[0] * t[0] + e[1] * t[1] + e[2] * t[2],
		e[3] * t[0] + e[4] * t[1] + e[5] * t[2],
		e[6] * t[0] + e[7] * t[1] + e[8] * t[2]
	];
}
var ie = (e) => e > .008856451679035631 ? Math.cbrt(e) : (P * e + 16) / 116, I = (e) => e > F ? e * e * e : (116 * e - 16) / P;
function ae(e) {
	let t = re(M, e), n = ie(t[0] / j[0]), r = ie(t[1] / j[1]), i = ie(t[2] / j[2]);
	return [
		116 * r - 16,
		500 * (n - r),
		200 * (r - i)
	];
}
function oe([e, t, n]) {
	let r = (e + 16) / 116, i = t / 500 + r, a = r - n / 200;
	return re(N, [
		I(i) * j[0],
		I(r) * j[1],
		I(a) * j[2]
	]);
}
//#endregion
//#region src/curve-edit.ts
var se = .0025, ce = 1 / 8, le = (e) => e < 0 ? 0 : e > 1 ? 1 : e;
function ue(e, t, n, r) {
	if (e.length >= 20) return null;
	let i = e.findIndex((e) => e.x > t);
	if (i === -1 && (i = e.length), i > 0 && t - e[i - 1].x <= .0025 || i < e.length && e[i].x - t <= .0025) return null;
	if (r === p.hue && e.length > 0) {
		let n = e[0].x, r = e[e.length - 1].x;
		if (i === 0 && t + 1 - r <= .0025 || i === e.length && n + 1 - t <= .0025) return null;
	}
	let a = e.map((e) => ({ ...e }));
	return a.splice(i, 0, {
		x: t,
		y: n
	}), {
		nodes: a,
		index: i
	};
}
function de(e, t, n) {
	let r = t > 0 ? e[t - 1].x : null, i = t < e.length - 1 ? e[t + 1].x : null;
	return (r === null || n - r > .0025) && (i === null || i - n > .0025);
}
function fe(e, t, n, r, i) {
	let a = le(n), o = le(r);
	if (!de(e, t, a)) return e;
	let s = e.length - 1;
	i === p.hue && s > 0 && (t === 0 && a + 1 - e[s].x < .0025 ? a = e[s].x + se - 1 : t === s && e[0].x + 1 - a < .0025 && (a = e[0].x + 1 - se));
	let c = e.map((e) => ({ ...e }));
	return c[t] = {
		x: a,
		y: o
	}, c;
}
function pe(e, t) {
	let n = 0;
	return e.forEach((r, i) => {
		Math.abs(r.x - t) < Math.abs(e[n].x - t) && (n = i);
	}), n;
}
function me(e, t, n, r) {
	return e.map((e) => {
		let i = Math.exp(-((t - e.x) * (t - e.x)) / (r * r));
		return {
			x: e.x,
			y: (1 - i) * e.y + i * n
		};
	});
}
function he(e, t, n) {
	let r = e * (1 + .1 * t), i = .2 / n;
	return r > 1 ? 1 : r < i ? i : r;
}
function ge(e, t, n) {
	let r = .02, i = .1 * n, a = e.map((e) => ({ ...e })), o = (e, t) => {
		if (!(e > 0 && e < 1)) return;
		let n = ue(a, e, t);
		n && (a = n.nodes);
	};
	return o(t.min - r, .5), o(t.min, .5 + i), o(t.mean, .5 + 2 * i), o(t.max, .5 + i), o(t.max + r, .5), a;
}
//#endregion
//#region src/graph-model.ts
var _e = .6, ve = .5, L = (e) => e < 0 ? 0 : e > 1 ? 1 : e;
function ye(e, t, n) {
	return {
		x: L((t - e.left) / e.width),
		y: 1 - L((n - e.top) / e.height)
	};
}
var be = (e, t) => t > e.top + e.height;
function xe([e, t, n]) {
	let r = Math.atan2(n, t);
	return [
		e,
		Math.hypot(t, n),
		r > 0 ? r / (2 * Math.PI) : 1 - Math.abs(r) / (2 * Math.PI)
	];
}
var R = xe(ae([
	k(0),
	k(.3),
	k(.7)
]));
function Se(e, t, n, r, i) {
	let a = (t + .5) / 63, o = t / 63;
	return e === p.lightness ? [
		100 * a,
		r * .5,
		n[2]
	] : e === p.chroma ? [
		50,
		n[1] * 2 * i * a,
		n[2]
	] : [
		50,
		r * .5,
		o
	];
}
function Ce(e, t, n, r, i = R) {
	let [a, o, s] = Se(e, n, i, 128 * ve * Math.SQRT2, ve), c = 1 - (r - .5) / 35, l = 1 - r / 35 + .5;
	return t === p.lightness ? [
		e === p.lightness ? a * c : a - 50 + 100 * c,
		o,
		s
	] : t === p.chroma ? [
		a,
		o * 2 * c,
		s
	] : [
		a,
		o,
		s + l
	];
}
var we = (e, t, n = R) => Se(e, t, n, 128 * Math.SQRT2, 1);
function Te(e) {
	let [t, n, r] = e, i = t, a = Math.cos(2 * Math.PI * r) * n, o = Math.sin(2 * Math.PI * r) * n, s = 1 - (Math.min(100, t) - i) / 100 * (Math.min(80, Math.max(0, t - 20)) / 80), c = i === 0 ? 1 : t / i * s * s * s, l = oe([
		t,
		a * c,
		o * c
	]);
	return [
		L(A(l[0])),
		L(A(l[1])),
		L(A(l[2]))
	];
}
function Ee(e) {
	let [t, n, r] = Te(e).map((e) => Math.round(e * 255));
	return `rgb(${t}, ${n}, ${r})`;
}
var z = /* @__PURE__ */ new Map(), De = 12;
function Oe(e, t) {
	let n = z.get(e);
	if (n) return n;
	let r = t();
	return z.size >= De && z.delete(z.keys().next().value), z.set(e, r), r;
}
function ke(e, t, n = R) {
	return Oe(`plot ${e} ${t} ${n.join(" ")}`, () => {
		let r = [];
		for (let i = 0; i < 36; i++) for (let a = 0; a < 64; a++) r.push(Ee(Ce(e, t, a, i, n)));
		return r;
	});
}
function Ae(e, t = R) {
	return Array.from({ length: 64 }, (n, r) => Te(we(e, r, t)));
}
function je(e, t) {
	let n = (t) => e === p.lightness ? t[0] / 100 : e === p.chroma ? t[1] / (128 * Math.SQRT2) : t[2];
	return {
		mean: n(t.mean),
		min: n(t.min),
		max: n(t.max)
	};
}
var Me = (e) => `${+(L(e) * 100).toFixed(4)}%`;
function Ne(e, t) {
	let n = [e];
	if (t) {
		let e = Me(t.min), r = Me(Math.max(t.min, t.max)), i = Me(t.mean);
		n.unshift(`linear-gradient(to right, transparent ${e}, rgba(255, 255, 255, 0.25) ${e} ${r}, transparent ${r})`), n.unshift(`linear-gradient(to right, transparent calc(${i} - 1px), rgba(255, 255, 255, 0.95) calc(${i} - 1px) calc(${i} + 1px), transparent calc(${i} + 1px))`);
	}
	return n.join(", ");
}
//#endregion
//#region src/params.ts
var Pe = "colour-zones", Fe = `${Pe}.lab`, Ie = [
	"curveL",
	"curveC",
	"curveH"
], Le = [
	"selectBy",
	"mode",
	"strength",
	"active",
	"count",
	"interpolation",
	...Ie
], B = (e) => `${Fe}.${e}`;
function Re(e, t) {
	let n = e.curves[t].nodes, r = E(e, t), i = e.selectBy === p.hue, a = n.map((e) => i ? (e.x % 1 + 1) % 1 : e.x), o = n.map((e, t) => t).sort((e, t) => a[e] - a[t]), s = Array(n.length);
	return o.forEach((e, t) => s[e] = t), Array.from({ length: 20 }, (e, t) => {
		let i = Math.min(t, n.length - 1), a = s[i];
		return [
			n[i].x,
			n[i].y,
			r.y[a],
			r.dy[a]
		];
	}).flat();
}
function V(e) {
	let t = {
		[B("selectBy")]: e.selectBy,
		[B("mode")]: e.mode,
		[B("strength")]: e.strength,
		[B("count")]: e.curves.map((e) => Math.min(e.nodes.length, 20)),
		[B("interpolation")]: e.curves.map((e) => e.interpolation)
	};
	for (let n of m) t[B(Ie[n])] = Re(e, n);
	return t;
}
function ze(e, t, n) {
	return Object.values(t).find((t) => t === e) ?? n;
}
var Be = (e, t) => Array.isArray(e) && e.length === t && e.every((e) => typeof e == "number" && Number.isFinite(e));
function Ve(t, n) {
	let r = b.curves[n], i = t[B("count")], a = t[B("interpolation")], o = t[B(Ie[n])], s = Be(a, 3) ? ze(a[n], e, r.interpolation) : r.interpolation;
	if (!Be(o, 80) || !Be(i, 3)) return {
		interpolation: s,
		nodes: r.nodes
	};
	let c = Math.min(20, Math.max(1, Math.round(i[n]))), l = [];
	for (let e = 0; e < c; e++) l.push({
		x: o[4 * e],
		y: o[4 * e + 1]
	});
	return {
		interpolation: s,
		nodes: l.every((e, t) => e.x >= 0 && e.x <= 1 && e.y >= 0 && e.y <= 1 && (t === 0 || e.x > l[t - 1].x)) ? l : r.nodes
	};
}
function H(e) {
	let t = e[B("strength")];
	return {
		selectBy: ze(e[B("selectBy")], p, b.selectBy),
		mode: ze(e[B("mode")], h, b.mode),
		strength: typeof t == "number" && Number.isFinite(t) ? Math.min(200, Math.max(-200, t)) : b.strength,
		curves: [
			Ve(e, p.lightness),
			Ve(e, p.chroma),
			Ve(e, p.hue)
		]
	};
}
var He = () => V(b), U, W;
function Ue(e) {
	W = e, U = e.react;
}
function We(e, t) {
	let { data: n, width: r, height: i } = e;
	if (r < 1 || i < 1) return null;
	let a = (e, t) => Math.min(t - 1, Math.max(0, Math.floor(e * t))), o = a(Math.min(t.x0, t.x1), r), s = a(Math.max(t.x0, t.x1), r), c = a(Math.min(t.y0, t.y1), i), l = a(Math.max(t.y0, t.y1), i);
	o === s && c === l && (o = Math.max(0, o - 1), s = Math.min(r - 1, s + 1), c = Math.max(0, c - 1), l = Math.min(i - 1, l + 1));
	let u = [
		0,
		0,
		0
	], d = [
		Infinity,
		Infinity,
		Infinity
	], f = [
		-Infinity,
		-Infinity,
		-Infinity
	], p = 0;
	for (let e = c; e <= l; e++) for (let t = o; t <= s; t++) {
		let i = 4 * (e * r + t), [a, o, s] = ae([
			n[i],
			n[i + 1],
			n[i + 2]
		]), c = [
			a,
			Math.hypot(o, s),
			ee(o, s)
		];
		if (c.every(Number.isFinite)) {
			for (let e = 0; e < 3; e++) u[e] += c[e], d[e] = Math.min(d[e], c[e]), f[e] = Math.max(f[e], c[e]);
			p++;
		}
	}
	return p === 0 ? null : {
		mean: [
			u[0] / p,
			u[1] / p,
			u[2] / p
		],
		min: [
			d[0],
			d[1],
			d[2]
		],
		max: [
			f[0],
			f[1],
			f[2]
		]
	};
}
function Ge(e) {
	let t = {}, n = {};
	for (let [r, i] of Object.entries(e.paramBag)) (r.startsWith("colour-zones.lab.") ? n : t)[r] = i;
	return {
		photoId: e.photoId,
		params: e.previewParams ?? e.params,
		others: t,
		ours: n
	};
}
function Ke(e, t) {
	let n = Object.keys(e);
	return n.length === Object.keys(t).length && n.every((n) => e[n] === t[n]);
}
var qe = (e, t) => e.photoId === t.photoId && e.params === t.params && Ke(e.others, t.others) && !Ke(e.ours, t.ours);
function Je(e) {
	let t = e.throttleMs ?? 150, n = !1, r = !1, i = !1, a = null, o = -Infinity, s = () => {
		a = null;
		let t = e.develop.getState();
		!n && t.photoId && (r = !0, o = Date.now(), e.render(t.previewParams ?? t.params).then((t) => {
			n || e.publish(t ? {
				data: t.data,
				width: t.width,
				height: t.height
			} : null);
		}).catch(() => {
			n || e.publish(null);
		}).finally(() => {
			r = !1, i && !n && (i = !1, c());
		}));
	};
	function c() {
		n || (r ? i = !0 : a === null && (a = setTimeout(s, Math.max(0, t - (Date.now() - o)))));
	}
	let l = Ge(e.develop.getState()), u = e.develop.subscribe((t, n) => {
		if (t.photoId !== n.photoId && !t.photoId) {
			e.publish(null);
			return;
		}
		if (!t.photoId || t.histogram === n.histogram) return;
		let r = Ge(t), i = qe(r, l);
		l = r, i || c();
	});
	return c(), () => {
		n = !0, u(), a !== null && clearTimeout(a), a = null;
	};
}
function Ye(e) {
	return Je({
		develop: W.stores.useDevelopStore,
		render: (e) => W.develop.captureFloatFrame(e, {
			point: "stage-input",
			stage: Fe,
			space: {
				encoding: "linear",
				primaries: "rec709"
			},
			maxEdge: 640
		}),
		publish: e
	});
}
//#endregion
//#region src/store.ts
var Xe = null;
function Ze() {
	Xe = W.stores.create((e) => ({
		channel: p.lightness,
		editByArea: !1,
		radius: ce,
		picker: null,
		picked: null,
		area: null,
		sample: null,
		awaitingSample: !1,
		setChannel: (t) => e({ channel: t }),
		setEditByArea: (t) => e({ editByArea: t }),
		setRadius: (t) => e({ radius: t }),
		setPicker: (t) => e(t === null ? {
			picker: t,
			picked: null,
			area: null,
			awaitingSample: !1
		} : { picker: t }),
		setPicked: (t, n) => e({
			picked: t,
			area: n
		}),
		setSample: (t) => e({ sample: t }),
		setAwaitingSample: (t) => e({ awaitingSample: t })
	}));
}
function G() {
	if (!Xe) throw Error("[colour-zones] store() called before activate()");
	return Xe;
}
//#endregion
//#region src/Overlay.tsx
var Qe = 6;
function $e(e, t) {
	let n = e.x0 === e.x1 && e.y0 === e.y1 ? Qe / 2 : 0, r = t.x + Math.min(e.x0, e.x1) * t.w - n, i = t.y + Math.min(e.y0, e.y1) * t.h - n, a = r + Math.max(Qe, Math.abs(e.x1 - e.x0) * t.w), o = i + Math.max(Qe, Math.abs(e.y1 - e.y0) * t.h);
	return [
		{
			x: r,
			y: i
		},
		{
			x: a,
			y: i
		},
		{
			x: a,
			y: o
		},
		{
			x: r,
			y: o
		}
	];
}
function et(e, t, n = !1) {
	if (!t || t.w <= 0 || t.h <= 0) return null;
	let r = (e.x - t.x) / t.w, i = (e.y - t.y) / t.h;
	return n ? {
		x: Math.min(1, Math.max(0, r)),
		y: Math.min(1, Math.max(0, i))
	} : r < 0 || r > 1 || i < 0 || i > 1 ? null : {
		x: r,
		y: i
	};
}
var tt = (e) => e.altKey ? 1 : e.shiftKey ? -1 : 0, K = null;
function nt(e, t) {
	let n = G().getState();
	if (n.picker === null) return;
	if (!n.sample) {
		K = {
			box: e,
			shape: t
		}, n.setPicked(null, e);
		return;
	}
	let r = We(n.sample, e);
	if (n.setPicked(r, e), !r || n.picker !== "create") return;
	let i = W.stores.useDevelopStore.getState(), a = H(i.paramBag), o = {
		interpolation: b.curves[n.channel].interpolation,
		nodes: ge(b.curves[n.channel].nodes, je(a.selectBy, r), t)
	};
	i.setDynParams(V(x(a, n.channel, o))), i.commitEdit("Colour Zones create curve");
}
function rt({ rect: e }) {
	let { useEffect: t, useRef: n, useState: r } = U, i = G()((e) => e.picker), a = G()((e) => e.area), o = n(null), s = n(null), [c, l] = r(null);
	t(() => {
		if (i === null) return;
		G().getState().setAwaitingSample(!0);
		let e = Ye((e) => {
			let t = G().getState();
			if (t.setAwaitingSample(!1), t.setSample(e), e) {
				if (K) {
					let { box: e, shape: t } = K;
					K = null, nt(e, t);
				} else t.picker === "show" && t.area && t.setPicked(We(e, t.area), t.area);
			}
		});
		return () => {
			e(), K = null, G().getState().setSample(null), G().getState().setAwaitingSample(!1);
		};
	}, [i]);
	let u = (t, n) => {
		let r = o.current;
		return r ? et(W.develop.framePoint(r, t.clientX, t.clientY), e, n) : null;
	}, d = (e) => {
		if (e.button !== 0) return;
		let t = u(e, !1);
		t && (e.preventDefault(), e.currentTarget.setPointerCapture?.(e.pointerId), s.current = {
			start: t,
			end: t
		}, l({
			x0: t.x,
			y0: t.y,
			x1: t.x,
			y1: t.y
		}));
	}, f = (e) => {
		let t = s.current;
		if (!t) return;
		let n = u(e, !0);
		n && (t.end = n, l({
			x0: t.start.x,
			y0: t.start.y,
			x1: n.x,
			y1: n.y
		}));
	}, p = (e) => {
		let t = s.current;
		s.current = null, l(null), e.currentTarget.releasePointerCapture?.(e.pointerId), t && nt({
			x0: t.start.x,
			y0: t.start.y,
			x1: t.end.x,
			y1: t.end.y
		}, tt(e));
	}, m = () => {
		s.current = null, l(null);
	}, h = c ?? a, { HandleShape: g } = W.develop, _ = h ? /* @__PURE__ */ U.createElement("svg", {
		width: "100%",
		height: "100%",
		style: {
			position: "absolute",
			inset: 0,
			overflow: "visible",
			pointerEvents: "none"
		}
	}, /* @__PURE__ */ U.createElement(g, {
		points: $e(h, e),
		closed: !0
	})) : null;
	return /* @__PURE__ */ U.createElement("div", {
		ref: o,
		style: {
			position: "absolute",
			inset: 0,
			cursor: W.cursors.resolve("pick")
		},
		onPointerDown: d,
		onPointerMove: f,
		onPointerUp: p,
		onPointerCancel: m
	}, _);
}
var it = {
	overlay: rt,
	zoomable: !0,
	onEscape: () => G().getState().setPicker(null)
};
function at() {
	return G().subscribe((e, t) => {
		e.picker === null != (t.picker === null) && W.develop.setCanvasTool(e.picker === null ? null : it);
	});
}
function ot() {
	let e = G()((e) => e.picker), t = W.develop.useCanvasToolHeld();
	return U.useEffect(() => {
		e !== null && !t && G().getState().setPicker(null);
	}, [e, t]), null;
}
//#endregion
//#region src/Graph.tsx
var st = 256, ct = [
	"Lightness",
	"Chroma",
	"Hue"
], lt = [
	"Lightness curve",
	"Chroma curve",
	"Hue curve"
], ut = 7, dt = .35, ft = .25, pt = .95, mt = .3, ht = .7, gt = {
	add: "add node",
	move: "move node",
	remove: "remove node",
	flatten: "reset node"
}, _t = "Drag to pull the curve towards the pointer; the wheel sizes the circle. Drag an arrow under the plot to slide its node. Ctrl+click adds a node; double-click resets the curve.";
function vt(e, t, n) {
	e.beginPath();
	for (let r = 0; r < st; r++) {
		let i = r / 255;
		r === 0 ? e.moveTo(t.x(i), t.y(n(i))) : e.lineTo(t.x(i), t.y(n(i)));
	}
	e.stroke();
}
function yt() {
	let { useEffect: e, useRef: t, useState: n } = U, { NodeCurveEditor: r } = W.components, i = W.ui.useResolvedTokens(), a = W.i18n.useT(), o = W.develop.useParamScope(), s = t(o);
	s.current = o;
	let c = H(o.getParams()), l = G()((e) => e.channel), u = G()((e) => e.editByArea), d = G()((e) => e.radius), f = G()((e) => e.picker), h = G()((e) => e.picked), [g, v] = n(null), [y, b] = n(-1), S = t(null), C = t(null), w = t(null), T = f === null ? null : h, E = T ? T.mean : R, O = {
		...c,
		strength: 0
	}, ee = D(O, l), k = c.curves[l].nodes;
	e(() => {
		let e = S.current;
		if (!e || !u) return;
		let t = (e) => {
			if (e.deltaY === 0) return;
			e.preventDefault();
			let t = G().getState(), n = H(s.current.getParams()).curves[t.channel].nodes.length;
			t.setRadius(he(t.radius, Math.sign(e.deltaY), n));
		};
		return e.addEventListener("wheel", t, { passive: !1 }), () => e.removeEventListener("wheel", t);
	}, [u]);
	let A = () => H(o.getParams()), j = (e, t = A()) => o.setParams(V(x(t, l, {
		...t.curves[l],
		nodes: e
	}))), M = (e) => o.commit(`Colour Zones ${e}`, { detail: `${ct[l]} curve` }), te = () => {
		let e = A();
		o.setParams(V(x(e, l, _(e.selectBy)))), M("reset curve");
	}, N = u && g && y < 0 ? g : null, ne = (e, t) => {
		if (t.decorativeColour) {
			let n = ke(c.selectBy, l, E), r = t.width / 64, i = t.height / 36;
			for (let a = 0; a < 36; a++) for (let o = 0; o < 64; o++) e.fillStyle = n[a * 64 + o], e.fillRect(t.left + o * r, t.top + a * i, r + .5, i + .5);
		}
		if (e.save(), e.fillStyle = i.textPrimary, e.strokeStyle = i.textPrimary, T) {
			let n = je(c.selectBy, T);
			e.globalAlpha = ft, e.fillRect(t.x(n.min), t.top, Math.max(0, n.max - n.min) * t.width, t.height), e.globalAlpha = pt, e.fillStyle = i.surface0, e.fillRect(t.x(n.mean) - 2, t.top, 4, t.height), e.fillStyle = i.textPrimary, e.fillRect(t.x(n.mean) - 1, t.top, 2, t.height);
		}
		e.lineWidth = 1.5, e.globalAlpha = dt;
		for (let n of m) n !== l && vt(e, t, D(O, n));
		if (N) {
			let n = (e) => D(x(O, l, {
				...c.curves[l],
				nodes: me(k, N.x, e, d)
			}), l), r = n(1), i = n(0);
			e.beginPath();
			for (let n = 0; n < st; n++) {
				let r = n / 255;
				n === 0 ? e.moveTo(t.x(r), t.y(i(r))) : e.lineTo(t.x(r), t.y(i(r)));
			}
			for (let n = 255; n >= 0; n--) {
				let i = n / 255;
				e.lineTo(t.x(i), t.y(r(i)));
			}
			e.closePath(), e.globalAlpha = mt, e.fill();
		}
		e.restore();
	}, P = (e, t) => {
		if (C.current = t, !u) return;
		N && (e.save(), e.beginPath(), e.rect(t.left, t.top, t.width, t.height), e.clip(), e.beginPath(), e.arc(t.x(N.x), t.y(ee(N.x)), d * t.width, 0, 2 * Math.PI), e.lineWidth = 1, e.strokeStyle = i.textPrimary, e.globalAlpha = ht, e.stroke(), e.restore());
		let n = 2 * t.top + t.height - 1;
		e.lineWidth = 1, e.strokeStyle = i.textMuted, e.fillStyle = i.textMuted, k.forEach((r, i) => {
			e.beginPath(), e.moveTo(t.x(r.x) - ut / 2, n), e.lineTo(t.x(r.x), n - ut), e.lineTo(t.x(r.x) + ut / 2, n), e.closePath(), i === y ? e.fill() : e.stroke();
		});
	}, F = (e) => {
		let t = C.current;
		if (!t) return null;
		let n = W.develop.framePoint(e.currentTarget, e.clientX, e.clientY);
		return {
			...ye(t, n.x, n.y),
			below: be(t, n.y)
		};
	}, re = (e) => {
		if (e.button !== 0) return;
		let t = F(e);
		if (!t) return;
		let n = A(), r = n.curves[l].nodes;
		if (e.ctrlKey || e.metaKey) {
			let e = ue(r, t.x, D({
				...n,
				strength: 0
			}, l)(t.x), n.selectBy);
			e && (j(e.nodes, n), M("add node"));
			return;
		}
		e.currentTarget.setPointerCapture?.(e.pointerId);
		let i = t.below ? pe(r, t.x) : -1;
		b(i), w.current = {
			node: i,
			dx: i >= 0 ? r[i].x - t.x : 0,
			moved: !1
		};
	}, ie = (e) => {
		let t = F(e);
		if (!t) return;
		v({
			x: t.x,
			y: t.y
		});
		let n = A(), r = n.curves[l].nodes, i = w.current;
		if (!i) {
			b(t.below ? pe(r, t.x) : -1);
			return;
		}
		if (i.node < 0) {
			j(me(r, t.x, t.y, G().getState().radius), n), i.moved = !0;
			return;
		}
		let a = r[i.node];
		if (!a) return;
		let o = fe(r, i.node, t.x + i.dx, a.y, n.selectBy);
		o !== r && (j(o, n), i.moved = !0);
	}, I = (e) => {
		let t = w.current;
		w.current = null, e.currentTarget.releasePointerCapture?.(e.pointerId), t?.moved && M(t.node < 0 ? "edit by area" : "move node");
	};
	return /* @__PURE__ */ U.createElement("div", { style: { position: "relative" } }, /* @__PURE__ */ U.createElement(r, {
		label: a(lt[l]),
		nodes: k,
		onChange: (e) => j(e),
		onCommit: (e) => M(gt[e]),
		onReset: te,
		evaluate: ee,
		baseline: .5,
		periodic: c.selectBy === p.hue,
		minGap: se,
		minNodes: 1,
		maxNodes: 20,
		aspect: _e,
		axisGradient: Ne(W.ui.gradients.bands(Ae(c.selectBy, E)), T ? je(c.selectBy, T) : null),
		paintBackground: ne,
		paintOverlay: P
	}), u ? /* @__PURE__ */ U.createElement("div", {
		ref: S,
		"data-edit-by-area": "",
		title: a(_t),
		style: {
			position: "absolute",
			inset: 0,
			cursor: W.cursors.resolve("crosshair"),
			touchAction: "none"
		},
		onPointerDown: re,
		onPointerMove: ie,
		onPointerUp: I,
		onPointerCancel: I,
		onPointerLeave: () => {
			w.current || (v(null), b(-1));
		},
		onDoubleClick: () => {
			w.current = null, te();
		},
		onContextMenu: (e) => e.preventDefault()
	}) : null);
}
//#endregion
//#region src/presets.ts
var q = 8, J = (e, t, n) => Array.from({ length: e }, (e, r) => ({
	x: r / t,
	y: n
})), Y = (t, n = e.centripetal) => ({
	interpolation: n,
	nodes: t
}), X = (e, t, n, r) => ({
	selectBy: e,
	mode: h.smooth,
	strength: 0,
	curves: [
		t,
		n,
		r
	]
});
function bt() {
	let e = J(7, 7, 0);
	return e[0].y = .65, e[1].x = 3 / 16, e[3].x = .5, e[4].x = .51, e[6].x = 15 / 16, X(p.hue, Y(J(7, 7, .5)), Y(e), Y(J(7, 7, .5)));
}
function xt() {
	let e = J(7, 7, 0);
	return e[0].y = .5, e[2].x = .25, e[1].x = .16, e[1].y = .3, X(p.hue, Y(J(7, 7, .5)), Y(e), Y(J(7, 7, .5)));
}
function St() {
	let e = J(q, 7, .5), t = J(q, 7, .5);
	for (let e = 3; e < q; e++) t[e].y += (e - 2.5) / 6 * .25;
	for (let t = 4; t < q; t++) e[t].y -= (t - 3.5) / 5 * .35;
	return X(p.chroma, Y(e), Y(t), Y(J(q, 7, .5)));
}
function Ct() {
	let e = J(7, 7, .5), t = J(7, 7, .5);
	return e[1].y = .45, t[1].y = .55, X(p.hue, Y(J(7, 7, .5)), Y(e), Y(t));
}
function wt() {
	return X(p.hue, Y([
		{
			x: 0,
			y: .61304
		},
		{
			x: .01,
			y: .61304
		},
		{
			x: .245283,
			y: .447962
		},
		{
			x: .498113,
			y: .529201
		},
		{
			x: .641509,
			y: .664967
		},
		{
			x: .879245,
			y: .777294
		},
		{
			x: .99,
			y: .61304
		}
	]), Y(J(7, 7, 0)), Y(J(7, 7, .5)));
}
function Tt() {
	let t = () => Y(J(8, 8, .5), e.monotone);
	return X(p.hue, t(), t(), t());
}
var Et = [
	{
		id: "bw-red",
		label: "B&W: with red",
		params: bt()
	},
	{
		id: "bw-skin",
		label: "B&W: with skin tones",
		params: xt()
	},
	{
		id: "polarizing",
		label: "Polarizing filter",
		params: St()
	},
	{
		id: "natural-skin",
		label: "Natural skin tones",
		params: Ct()
	},
	{
		id: "bw-film",
		label: "B&W: film",
		params: wt()
	},
	{
		id: "hsl-base",
		label: "HSL base setting",
		params: Tt()
	}
], Dt = [
	{
		value: String(p.lightness),
		label: "Lightness"
	},
	{
		value: String(p.chroma),
		label: "Chroma"
	},
	{
		value: String(p.hue),
		label: "Hue"
	}
], Ot = [{
	value: String(h.smooth),
	label: "Smooth"
}, {
	value: String(h.strong),
	label: "Strong"
}], kt = [
	{
		value: String(e.cubic),
		label: "Cubic spline"
	},
	{
		value: String(e.centripetal),
		label: "Centripetal spline"
	},
	{
		value: String(e.monotone),
		label: "Monotonic spline"
	}
], Z = {
	selectBy: "What each pixel is placed on the curves by: its lightness, chroma or hue. Hue wraps around, so the curves' ends meet. Changing it starts everything over: every curve, Process mode back to Smooth and Mix back to 0.",
	mode: "Smooth: selecting by hue, the lightness and hue curves fade out towards grey, where hue means little. Strong: every curve applies in full.",
	mix: "Stretches every curve away from the centre line: 100 doubles the curves' effect, −100 flattens them and −200 turns them upside down.",
	interpolation: "How the edited curve runs between its nodes. Cubic is the smoothest and can overshoot them, Monotonic never overshoots. Each curve keeps its own until something replaces it: Create curve, a double-click on the graph, Select by and Reset to defaults start it over at Centripetal, and a preset sets its own.",
	editByArea: "Drag on the graph to pull every node near the pointer towards it; the wheel sizes the circle."
}, At = {
	flex: "1 1 0px",
	minWidth: "max-content",
	whiteSpace: "nowrap"
}, jt = {
	show: "Show a colour from the image on the graph. Click a point or drag an area; Esc cancels.",
	create: "Create the curve from an area of the image. Drag for a flat curve, Alt+drag to raise it, Shift+drag to lower it; Esc cancels."
}, Mt = (e) => Math.min(200, Math.max(-200, e));
function Nt() {
	let { useEffect: e } = U, { Slider: t } = W.components, { Button: n, PickerButton: r, Field: i, LoadingDots: a, Row: o, SegmentedControl: s, Select: c, Stack: l, Toggle: u, useDelayedFlag: d } = W.ui, f = W.i18n.useT(), p = W.develop.useParamScope(), m = G()((e) => e.channel), h = G()((e) => e.editByArea), g = G()((e) => e.picker), _ = d(G()((e) => e.awaitingSample)), y = p.maskId !== null, b = H(p.getParams()), S = () => H(p.getParams()), C = (e) => p.setParams(V(e)), w = (e, t) => p.commit(`Colour Zones ${e}`, { detail: t });
	e(() => {
		if (!y) return () => G().getState().setPicker(null);
	}, [y]);
	let T = (e) => e.map((e) => ({
		...e,
		label: f(e.label)
	})), E = (e, t, n, r, a) => /* @__PURE__ */ U.createElement(i, {
		label: f(e),
		title: f(t)
	}, /* @__PURE__ */ U.createElement(c, {
		ariaLabel: f(e),
		value: String(n),
		options: T(r),
		onChange: (e) => a(Number(e))
	})), D = (e) => G().getState().setPicker(g === e ? null : e);
	return /* @__PURE__ */ U.createElement(l, {
		gap: 6,
		style: y ? void 0 : { padding: 12 }
	}, /* @__PURE__ */ U.createElement(c, {
		ariaLabel: f("Colour Zones preset"),
		value: "",
		placeholder: f("Presets"),
		options: Et.map((e) => ({
			value: e.id,
			label: f(e.label)
		})),
		onChange: (e) => {
			let t = Et.find((t) => t.id === e);
			t && (C(t.params), w("preset", t.label));
		}
	}), /* @__PURE__ */ U.createElement(s, {
		size: "sm",
		value: String(m),
		options: T(Dt),
		onChange: (e) => G().getState().setChannel(Number(e))
	}), y ? null : /* @__PURE__ */ U.createElement(o, {
		gap: 6,
		wrap: !0
	}, /* @__PURE__ */ U.createElement(r, {
		style: At,
		active: g === "show",
		busy: g === "show" && _,
		title: f(jt.show),
		onClick: () => D("show")
	}), /* @__PURE__ */ U.createElement(n, {
		size: "sm",
		style: At,
		active: g === "create",
		title: f(jt.create),
		"aria-pressed": g === "create",
		onClick: () => D("create")
	}, g === "create" && _ ? /* @__PURE__ */ U.createElement(a, { label: f("Create curve") }) : f("Create curve"))), /* @__PURE__ */ U.createElement(yt, null), /* @__PURE__ */ U.createElement(u, {
		label: f("Edit by area"),
		title: f(Z.editByArea),
		checked: h,
		onChange: (e) => G().getState().setEditByArea(e)
	}), E("Select by", Z.selectBy, b.selectBy, Dt, (e) => {
		e !== S().selectBy && (C(v(e)), w("select by", Dt[e].label));
	}), E("Process mode", Z.mode, b.mode, Ot, (e) => {
		C({
			...S(),
			mode: e
		}), w("process mode");
	}), /* @__PURE__ */ U.createElement(t, {
		label: f("Mix"),
		value: Math.round(b.strength),
		min: -200,
		max: 200,
		step: 1,
		defaultValue: 0,
		title: f(Z.mix),
		onChange: (e) => C({
			...S(),
			strength: Mt(Math.round(e))
		}),
		onCommit: () => w("mix")
	}), E("Interpolation method", Z.interpolation, b.curves[m].interpolation, kt, (e) => {
		let t = S();
		C(x(t, m, {
			...t.curves[m],
			interpolation: e
		})), w("interpolation");
	}));
}
//#endregion
//#region src/stage.ts
function Q(e) {
	let t = e.toPrecision(10);
	return t.includes("e") ? e.toFixed(12) : t;
}
function Pt(e) {
	return `mat3(${[
		0,
		3,
		6,
		1,
		4,
		7,
		2,
		5,
		8
	].map((t) => Q(e[t])).join(", ")})`;
}
var Ft = "20", It = Q(ne), Lt = Q(F), Rt = Q(P), zt = `vec3(${j.map(Q).join(", ")})`, Bt = Q(T), $ = Q(2 * Math.PI), Vt = Q(1 / (128 * Math.SQRT2)), Ht = `
vec3 czDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
vec3 czEncode(vec3 x) {
  vec3 a = abs(x);
  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));
}
float czF(float t) {
  return t > ${It} ? pow(t, 1.0 / 3.0) : (${Rt} * t + 16.0) / 116.0;
}
float czFInv(float f) {
  return f > ${Lt} ? f * f * f : (116.0 * f - 16.0) / ${Rt};
}
vec3 czLab(vec3 rgb) {
  const mat3 toXyz = ${Pt(M)};
  vec3 r = (toXyz * rgb) / ${zt};
  vec3 f = vec3(czF(r.x), czF(r.y), czF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 czRgb(vec3 lab) {
  const mat3 toRgb = ${Pt(N)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  return toRgb * (vec3(czFInv(fx), czFInv(fy), czFInv(fz)) * ${zt});
}

// dt_Lab_2_LCH's hue from an atan2 angle.
float czLchHue(float turn) {
  return turn > 0.0 ? turn / ${$} : 1.0 - abs(turn) / ${$};
}

// spline_base::operator()'s cubic Hermite piece from node a to node b, h
// apart; a node holds x, y, the knot's y and its tangent.
float czPiece(vec4 a, vec4 b, float h, float v) {
  float t = (v - a.x) / h;
  float t2 = t * t;
  float t3 = t2 * t;
  return (2.0 * t3 - 3.0 * t2 + 1.0) * a.z + (t3 - 2.0 * t2 + t) * h * a.w
    + (-2.0 * t3 + 3.0 * t2) * b.z + (t3 - t2) * h * b.w;
}

// The curve clamped to [0, 1] and rounded as darktable's table holds it
// (model.ts quantize).
float czTable(float y) {
  return floor(clamp(y, 0.0, 1.0) * 65535.0 + 0.5) / 65536.0;
}
`;
function Ut(e, t, n) {
	return `
    {
      int czN = clamp(${t}, 1, ${Ft});
      float czX = czV;
      vec4 czFirst = ${e}[0];
      vec4 czLast = ${e}[czN - 1];
      float czY;
      if (czN == 1 || (!czWrap && czX <= czFirst.x)) {
        czY = czFirst.z;
      } else if (!czWrap && czX >= czLast.x) {
        czY = czLast.z;
      } else {
        if (czWrap) {
          czX = mod(czX, 1.0);
          if (czX < czFirst.x) czX += 1.0;
        }
        int czAbove = czN;
        for (int czK = 0; czK < ${Ft}; czK++) {
          if (czK >= czN) break;
          if (${e}[czK].x > czX) { czAbove = czK; break; }
        }
        int czI0 = czWrap ? (czAbove > 0 ? czAbove - 1 : czN - 1) : min(czAbove - 1, czN - 2);
        int czI1 = czI0 + 1 < czN ? czI0 + 1 : 0;
        vec4 czA = ${e}[czI0];
        vec4 czB = ${e}[czI1];
        czY = czPiece(czA, czB, czI1 > czI0 ? czB.x - czA.x : czB.x - (czA.x - 1.0), czX);
      }
      ${n} = czTable(czY);
    }`;
}
var Wt = `
{
  if (active != 0) {
    vec3 czPix = czLab(czDecode(c));
    float czC = length(czPix.yz);
    float czTurn = czC > 0.0 ? atan(czPix.z, czPix.y) : 0.0;
    float czH = mod(czTurn + ${$}, ${$}) / ${$};
    bool czStrong = mode == ${h.strong};
    float czS;
    float czBlend = 0.0;
    if (czStrong) {
      czS = selectBy == ${p.lightness} ? czPix.x * 0.01
        : selectBy == ${p.chroma} ? czC * ${Vt}
        : czLchHue(czTurn);
      czS = clamp(czS, 0.0, 1.0);
    } else if (selectBy == ${p.lightness}) {
      czS = min(1.0, czPix.x / 100.0);
    } else if (selectBy == ${p.chroma}) {
      czS = min(1.0, czC / 128.0);
    } else {
      czS = czH;
      czBlend = (1.0 - czC / 128.0) * (1.0 - czC / 128.0);
    }
    float czV = clamp(czS * ${Bt}, 0.0, 1.0);
    bool czWrap = selectBy == ${p.hue};
    float czLm;
    float czCm;
    float czHm;${Ut("curveL", "count.x", "czLm")}${Ut("curveC", "count.y", "czCm")}${Ut("curveH", "count.z", "czHm")}
    if (czStrong) {
      float czTurns = czLchHue(czTurn) + czHm - 0.5;
      float czChroma = czC * 2.0 * czCm;
      czPix = vec3(czPix.x * exp2(4.0 * (czLm - 0.5)), cos(${$} * czTurns) * czChroma, sin(${$} * czTurns) * czChroma);
    } else {
      float czLs = czBlend * 0.5 + (1.0 - czBlend) * czLm - 0.5;
      float czHs = czBlend * 0.5 + (1.0 - czBlend) * czHm - 0.5;
      float czChroma = 2.0 * czCm * czC;
      czPix = vec3(czPix.x * exp2(4.0 * czLs), cos(${$} * (czH + czHs)) * czChroma, sin(${$} * (czH + czHs)) * czChroma);
    }
    c = czEncode(czRgb(czPix));
  }
}
`, Gt = {
	selectBy: {
		glslType: "int",
		range: {
			min: 0,
			max: 2,
			step: 1
		}
	},
	mode: {
		glslType: "int",
		range: {
			min: 0,
			max: 1,
			step: 1
		}
	},
	strength: {
		glslType: "float",
		range: {
			min: -200,
			max: 200,
			step: 1
		}
	}
}, Kt = {
	selectBy: { options: [
		"Lightness",
		"Chroma",
		"Hue"
	] },
	mode: { options: ["Smooth", "Strong"] }
}, qt = {
	selectBy: "select by",
	mode: "process mode",
	strength: "mix",
	active: "active",
	count: "nodes",
	interpolation: "interpolation method",
	curveL: "lightness curve",
	curveC: "chroma curve",
	curveH: "hue curve"
};
function Jt() {
	let e = V(b);
	return Le.map((t) => {
		let n = e[B(t)], r = qt[t], i = Gt[t];
		return t === "active" ? {
			key: t,
			glslType: "int",
			default: 1,
			label: r,
			derived: !0
		} : i ? {
			key: t,
			glslType: i.glslType,
			default: n,
			label: r,
			range: i.range,
			display: Kt[t]
		} : t === "count" || t === "interpolation" ? {
			key: t,
			glslType: "ivec3",
			default: n,
			label: r
		} : {
			key: t,
			glslType: "vec4",
			length: 20,
			default: n,
			label: r
		};
	});
}
function Yt(e) {
	return { active: +!S(H(Object.fromEntries(Le.map((t) => [B(t), e[t]])))) };
}
function Xt() {
	return {
		id: Fe,
		name: "Colour Zones",
		phase: "display-adjust",
		space: { encoding: "perceptual" },
		glsl: Wt,
		helpers: Ht,
		uniforms: Jt(),
		deriveUniforms: Yt,
		presetScope: "global",
		mask: { maskable: !0 },
		dormantWhen: { active: 0 },
		after: ["colour-correction.lab"]
	};
}
//#endregion
//#region src/index.tsx
var Zt = `${Pe}.panel`, Qt = `${Pe}.overlay`, $t = null, en = null;
function tn() {
	let e = W.stores.useDevelopStore.getState();
	e.setDynParams(He()), e.commitEdit("Colour Zones reset", { detail: "All settings" });
}
function nn(e) {
	Ue(e), Ze(), $t = e, en = at(), e.registerProcessingStage(Xt()), e.registerPanel({
		id: Zt,
		title: "Colour Zones",
		component: Nt,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 268
		},
		modules: ["develop"],
		onReset: tn,
		mask: {
			component: Nt,
			owns: Le.map(B)
		}
	}), e.registerSlot({
		id: Qt,
		slot: "develop-canvas-overlay",
		component: ot,
		order: 60
	});
}
function rn() {
	let e = $t;
	if (e) {
		$t = null;
		try {
			G().getState().setPicker(null), en?.(), en = null, e.unregisterProcessingStage(Fe), e.unregisterSlot(Qt);
		} catch (e) {
			console.warn("[colour-zones] deactivate failed:", e);
		}
	}
}
//#endregion
export { Qt as OVERLAY_ID, Zt as PANEL_ID, nn as activate, rn as deactivate };

//# sourceMappingURL=index.js.map