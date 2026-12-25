// Stand-ins for what his page asked of jQuery and of a mouse on a big screen.
var $ = {get: function (url, done) {
	fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.text(); }).then(done)
		.catch(function () { document.getElementById('title').textContent = 'That data set could not be loaded. Please try again.'; });
}};
// The map shrinks on a small screen, so a press is measured in his 800 x 540.
function mapX(ev) { return ev.offsetX * canvas.width / canvas.clientWidth; }
function mapY(ev) { return ev.offsetY * canvas.height / canvas.clientHeight; }
// county.js draws the map at once. His own finer outlines still come from Google, as in 2012, and take over when they arrive.
window.addEventListener('load', function () {
	var s = document.createElement('script');
	s.src = 'https://webtoycdn.appspot.com/county800x540.090.js';
	s.onload = function () { zoomed = false; imgData = undefined; drawDataset(dataset); };
	document.head.appendChild(s);
});
// On a phone or an upright tablet his list becomes a drop-down, set to the map that shows, and the legend's numbers grow to stay readable.
function legendScale() { return Math.max(1, Math.min(2.2, 760 / canvas.clientWidth)); }
function legendRect(x, y) { var k = legendScale(); return [x-30*k, y-5*k, 30*k, 10*k]; }
var narrow = matchMedia('(max-width: 959px)');
function fitList() {
	var list = document.querySelector('select');
	list.size = narrow.matches ? 1 : 20;
	for (var i=0; narrow.matches && i<list.options.length; i++)
		if (dataset && list.options[i].value.split(',')[2] == dataset.file) list.selectedIndex = i;
}
window.addEventListener('load', function () { setTimeout(fitList, 0); narrow.addEventListener('change', fitList); });
