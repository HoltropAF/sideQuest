// Copies the set-up text of the database, and shows it.
var sql = "";
fetch("/setup.sql").then(function (answer) { if (!answer.ok) throw new Error(); return answer.text(); }).then(function (text) {
  sql = text;
  document.getElementById("sql").textContent = text;
}).catch(function () {});
document.getElementById("copy").addEventListener("click", function () {
  var say = document.getElementById("copied");
  if (!sql) { say.textContent = "Not loaded yet. Try again in a moment."; return; }
  navigator.clipboard.writeText(sql).then(function () { say.textContent = "Copied. Paste it in the SQL Editor."; }, function () { say.textContent = "Open “See what it does” and copy it there."; document.querySelector("details").open = true; });
});
