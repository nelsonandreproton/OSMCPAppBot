(function () {
  "use strict";

  let data = null;
  let provasMap = {};

  // DOM references
  const provasList = document.getElementById("provas-list");
  const searchProvas = document.getElementById("search-provas");
  const filterDistrito = document.getElementById("filter-distrito");
  const filterPublico = document.getElementById("filter-publico");
  const filterPrivado = document.getElementById("filter-privado");
  const filterUniversitario = document.getElementById("filter-universitario");
  const filterPolitecnico = document.getElementById("filter-politecnico");
  const filterLicenciatura = document.getElementById("filter-licenciatura");
  const filterMestrado = document.getElementById("filter-mestrado");
  const sortBy = document.getElementById("sort-by");
  const resultsCount = document.getElementById("results-count");
  const resultsList = document.getElementById("results-list");
  const clearDistrito = document.getElementById("clear-distrito");
  const btnClearAll = document.getElementById("btn-clear-all");

  // Load data
  fetch("data/cursos.json")
    .then(function (res) { return res.json(); })
    .then(function (json) {
      data = json;
      init();
    })
    .catch(function (err) {
      resultsList.innerHTML =
        '<div class="empty-state"><p>Erro ao carregar dados. Verifique que o ficheiro cursos.json existe.</p></div>';
      console.error("Erro ao carregar dados:", err);
    });

  function init() {
    // Build provas map
    data.provas.forEach(function (p) {
      provasMap[p.codigo] = p.nome;
    });

    renderProvas();
    renderDistritos();
    bindEvents();
  }

  function renderProvas() {
    // Group provas by grupo
    var groups = {};
    data.provas.forEach(function (p) {
      if (!groups[p.grupo]) groups[p.grupo] = [];
      groups[p.grupo].push(p);
    });

    var groupOrder = ["Ciências", "Economia e Social", "Humanidades", "Artes", "Línguas"];
    var html = "";

    groupOrder.forEach(function (groupName) {
      var provas = groups[groupName];
      if (!provas) return;

      html += '<div class="provas-group">';
      html += '<div class="provas-group-title">' + groupName + "</div>";

      provas.forEach(function (p) {
        html +=
          '<label class="checkbox-label prova-item" data-nome="' +
          p.nome.toLowerCase() +
          '">' +
          '<input type="checkbox" class="prova-checkbox" value="' +
          p.codigo +
          '"> ' +
          p.nome +
          "</label>";
      });

      html += "</div>";
    });

    provasList.innerHTML = html;
  }

  function renderDistritos() {
    var distritos = new Set();
    data.cursos.forEach(function (c) {
      distritos.add(c.distrito);
    });

    var sorted = Array.from(distritos).sort(function (a, b) {
      return a.localeCompare(b, "pt");
    });

    sorted.forEach(function (d) {
      var opt = document.createElement("option");
      opt.value = d;
      opt.textContent = d;
      filterDistrito.appendChild(opt);
    });
  }

  function bindEvents() {
    provasList.addEventListener("change", update);

    searchProvas.addEventListener("input", function () {
      var term = searchProvas.value.toLowerCase().trim();
      var items = provasList.querySelectorAll(".prova-item");
      items.forEach(function (item) {
        var nome = item.getAttribute("data-nome");
        if (term === "" || nome.indexOf(term) !== -1) {
          item.classList.remove("hidden");
        } else {
          item.classList.add("hidden");
        }
      });
    });

    filterDistrito.addEventListener("change", update);
    filterPublico.addEventListener("change", update);
    filterPrivado.addEventListener("change", update);
    filterUniversitario.addEventListener("change", update);
    filterPolitecnico.addEventListener("change", update);
    filterLicenciatura.addEventListener("change", update);
    filterMestrado.addEventListener("change", update);
    sortBy.addEventListener("change", update);

    clearDistrito.addEventListener("click", function () {
      var options = filterDistrito.options;
      for (var i = 0; i < options.length; i++) {
        options[i].selected = false;
      }
      update();
    });

    btnClearAll.addEventListener("click", function () {
      // Clear provas
      var checkboxes = provasList.querySelectorAll(".prova-checkbox");
      checkboxes.forEach(function (cb) { cb.checked = false; });

      // Clear distrito
      var options = filterDistrito.options;
      for (var i = 0; i < options.length; i++) {
        options[i].selected = false;
      }

      // Reset filters to checked
      filterPublico.checked = true;
      filterPrivado.checked = true;
      filterUniversitario.checked = true;
      filterPolitecnico.checked = true;
      filterLicenciatura.checked = true;
      filterMestrado.checked = true;

      // Clear search
      searchProvas.value = "";
      var items = provasList.querySelectorAll(".prova-item");
      items.forEach(function (item) { item.classList.remove("hidden"); });

      // Reset sort
      sortBy.value = "nome";

      update();
    });
  }

  function getSelectedProvas() {
    var selected = [];
    var checkboxes = provasList.querySelectorAll(".prova-checkbox:checked");
    checkboxes.forEach(function (cb) {
      selected.push(cb.value);
    });
    return selected;
  }

  function getSelectedDistritos() {
    var selected = [];
    var options = filterDistrito.selectedOptions;
    for (var i = 0; i < options.length; i++) {
      if (options[i].value !== "") {
        selected.push(options[i].value);
      }
    }
    return selected;
  }

  function cursoMatchesProvas(curso, selectedProvas) {
    // A course matches if ALL its prova groups are satisfied
    return curso.provasIngresso.every(function (grupo) {
      // Count how many of the user's provas match this group's options
      var matches = grupo.opcoes.filter(function (opcao) {
        return selectedProvas.indexOf(opcao) !== -1;
      });
      return matches.length >= grupo.obrigatorias;
    });
  }

  function filterCursos(selectedProvas) {
    var distritos = getSelectedDistritos();

    var tipos = [];
    if (filterPublico.checked) tipos.push("Público");
    if (filterPrivado.checked) tipos.push("Privado");

    var subtipos = [];
    if (filterUniversitario.checked) subtipos.push("Universitário");
    if (filterPolitecnico.checked) subtipos.push("Politécnico");

    var graus = [];
    if (filterLicenciatura.checked) graus.push("Licenciatura");
    if (filterMestrado.checked) graus.push("Mestrado Integrado");

    return data.cursos.filter(function (c) {
      // Match provas
      if (!cursoMatchesProvas(c, selectedProvas)) return false;

      // Match distrito
      if (distritos.length > 0 && distritos.indexOf(c.distrito) === -1) return false;

      // Match tipo
      if (tipos.length > 0 && tipos.indexOf(c.tipo) === -1) return false;

      // Match subtipo
      if (subtipos.length > 0 && subtipos.indexOf(c.subtipo) === -1) return false;

      // Match grau
      if (graus.length > 0 && graus.indexOf(c.grau) === -1) return false;

      return true;
    });
  }

  function sortCursos(cursos) {
    var sortVal = sortBy.value;
    return cursos.slice().sort(function (a, b) {
      switch (sortVal) {
        case "nome":
          return a.nome.localeCompare(b.nome, "pt");
        case "instituicao":
          return a.instituicao.localeCompare(b.instituicao, "pt");
        case "distrito":
          var d = a.distrito.localeCompare(b.distrito, "pt");
          return d !== 0 ? d : a.nome.localeCompare(b.nome, "pt");
        case "vagas-desc":
          return b.vagas - a.vagas;
        case "vagas-asc":
          return a.vagas - b.vagas;
        default:
          return 0;
      }
    });
  }

  function renderProvasIngresso(curso, selectedProvas) {
    var html = '<div class="course-provas-title">Provas de ingresso exigidas</div>';

    curso.provasIngresso.forEach(function (grupo, idx) {
      var labels = grupo.opcoes.map(function (cod) {
        var nome = provasMap[cod] || cod;
        var isMatch = selectedProvas.indexOf(cod) !== -1;
        return isMatch
          ? '<span class="prova-match">' + nome + "</span>"
          : nome;
      });

      var separator = grupo.opcoes.length > 1 ? " ou " : "";
      var prefix = curso.provasIngresso.length > 1 ? (idx + 1) + ". " : "";

      html +=
        '<div class="prova-conjunto">' +
        prefix +
        labels.join(separator) +
        "</div>";
    });

    return html;
  }

  function renderResults(cursos, selectedProvas) {
    if (selectedProvas.length === 0) {
      resultsCount.textContent = "Seleciona pelo menos uma prova de ingresso";
      resultsList.innerHTML =
        '<div class="empty-state">' +
        '<div class="empty-icon">&#x1F393;</div>' +
        "<p>Seleciona as provas de ingresso que realizaste para ver os cursos compatíveis.</p>" +
        "</div>";
      return;
    }

    if (cursos.length === 0) {
      resultsCount.textContent = "Nenhum curso encontrado";
      resultsList.innerHTML =
        '<div class="empty-state">' +
        '<div class="empty-icon">&#x1F50D;</div>' +
        "<p>Nenhum curso encontrado com os filtros selecionados. Tenta ajustar as provas ou os filtros.</p>" +
        "</div>";
      return;
    }

    resultsCount.innerHTML =
      "<strong>" + cursos.length + "</strong> curso" +
      (cursos.length !== 1 ? "s" : "") + " encontrado" +
      (cursos.length !== 1 ? "s" : "");

    var html = "";
    cursos.forEach(function (c) {
      var tipoClass = c.tipo === "Público" ? "tag-publico" : "tag-privado";
      var subtipoClass = c.subtipo === "Universitário" ? "tag-universitario" : "tag-politecnico";

      html +=
        '<article class="course-card">' +
          '<div class="course-card-header">' +
            '<div class="course-name">' + escapeHtml(c.nome) + "</div>" +
            '<div class="course-vagas">' + c.vagas + " vagas</div>" +
          "</div>" +
          '<div class="course-instituicao">' + escapeHtml(c.instituicao) + "</div>" +
          '<div class="course-tags">' +
            '<span class="tag ' + tipoClass + '">' + c.tipo + "</span>" +
            '<span class="tag ' + subtipoClass + '">' + c.subtipo + "</span>" +
            '<span class="tag tag-distrito">' + c.distrito + "</span>" +
            '<span class="tag tag-grau">' + c.grau + "</span>" +
          "</div>" +
          '<div class="course-provas">' +
            renderProvasIngresso(c, selectedProvas) +
          "</div>" +
        "</article>";
    });

    resultsList.innerHTML = html;
  }

  function update() {
    var selectedProvas = getSelectedProvas();
    var filtered = selectedProvas.length > 0 ? filterCursos(selectedProvas) : [];
    var sorted = sortCursos(filtered);
    renderResults(sorted, selectedProvas);
  }

  function escapeHtml(str) {
    var div = document.createElement("div");
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }
})();
