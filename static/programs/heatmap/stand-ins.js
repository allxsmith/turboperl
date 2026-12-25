// Stand-ins for what his page asked of jQuery and of a mouse on a big screen.
var $ = {get: function (url, done) {
	fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.text(); }).then(done)
		.catch(function () { document.getElementById('title').textContent = 'That data set could not be loaded. Please try again.'; });
}};
// The map shrinks on a small screen, so a press is measured in his 800 x 540.
function mapX(ev) { return ev.offsetX * canvas.width / canvas.clientWidth; }
function mapY(ev) { return ev.offsetY * canvas.height / canvas.clientHeight; }
