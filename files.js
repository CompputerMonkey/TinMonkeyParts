/* Lists everything in the repository's "files" folder on the Resources page.
   To add a download, put it in the files folder and push. No code changes needed.
   The file name becomes the title: "fan-shroud-install-guide.pdf" shows as
   "fan shroud install guide". */
(function () {
  const FOLDER_API = "https://api.github.com/repos/CompputerMonkey/TinMonkeyParts/contents/files";
  const FOLDER_PAGE = "https://github.com/CompputerMonkey/TinMonkeyParts/tree/main/files";

  const box = document.getElementById("file-list");
  if (!box) return;

  function showMessage(text) {
    const message = document.createElement("p");
    message.textContent = text;
    box.replaceChildren(message);
    return message;
  }

  function fileSize(bytes) {
    if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function addCell(row, tag, content) {
    const cell = document.createElement(tag);
    cell.append(content);
    row.append(cell);
  }

  function showFiles(files) {
    const table = document.createElement("table");
    table.className = "parts-table";

    const header = document.createElement("tr");
    ["File", "Type", "Size", "Link"].forEach(function (title) { addCell(header, "th", title); });
    table.append(header);

    files.forEach(function (file) {
      const dot = file.name.lastIndexOf(".");
      const title = (dot > 0 ? file.name.slice(0, dot) : file.name).replace(/[-_]+/g, " ");

      const link = document.createElement("a");
      link.href = "files/" + encodeURIComponent(file.name);
      link.className = "card-btn";
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = "Open";
      link.setAttribute("aria-label", "Open " + title);

      const row = document.createElement("tr");
      addCell(row, "td", title);
      addCell(row, "td", dot > 0 ? file.name.slice(dot + 1).toUpperCase() : "File");
      addCell(row, "td", fileSize(file.size));
      addCell(row, "td", link);
      table.append(row);
    });
    box.replaceChildren(table);
  }

  fetch(FOLDER_API)
    .then(function (response) {
      if (response.status === 404) return [];
      if (!response.ok) throw new Error("GitHub answered " + response.status);
      return response.json();
    })
    .then(function (items) {
      const files = items.filter(function (item) {
        return item.type === "file" && !/^(\.|readme)/i.test(item.name);
      });
      if (files.length === 0) showMessage("No files yet. Check back soon.");
      else showFiles(files);
    })
    .catch(function () {
      const link = document.createElement("a");
      link.href = FOLDER_PAGE;
      link.textContent = "View the files on GitHub";
      showMessage("The file list could not load right now. ").append(link);
    });
})();
