# Plano: Web App - Pesquisa de Cursos por Provas de Ingresso

## Objetivo
Web app que permite ao utilizador selecionar disciplinas de exames nacionais (provas de ingresso) e obter a lista de cursos universitários portugueses que aceitam essas provas, com filtros por distrito e tipo de ensino (público/privado).

---

## Arquitetura

**Stack tecnológica:**
- **Frontend**: HTML5 + CSS3 + JavaScript (vanilla, sem frameworks)
- **Dados**: Ficheiro JSON estático com dados dos cursos
- **Scraper**: Script Python para recolha de dados do site da DGES
- **Deploy**: Estático (pode ser servido em qualquer hosting - GitHub Pages, Netlify, etc.)

**Justificação**: App simples de consulta de dados, não necessita de backend nem base de dados. Uma SPA vanilla com um ficheiro JSON é a solução mais leve e fácil de manter.

---

## Estrutura do Projeto

```
OSMCPAppBot/
├── index.html              # Página principal da aplicação
├── css/
│   └── style.css           # Estilos da aplicação
├── js/
│   └── app.js              # Lógica da aplicação
├── data/
│   └── cursos.json         # Base de dados dos cursos
├── scraper/
│   ├── scraper.py          # Script de scraping da DGES
│   └── requirements.txt    # Dependências Python do scraper
└── LICENSE
```

---

## Modelo de Dados (`cursos.json`)

```json
{
  "metadata": {
    "ano": "2025/2026",
    "fonte": "DGES - dges.gov.pt",
    "atualizado": "2026-02-11"
  },
  "provas": [
    { "codigo": "02", "nome": "Biologia e Geologia" },
    { "codigo": "07", "nome": "Física e Química" },
    { "codigo": "16", "nome": "Matemática" },
    { "codigo": "18", "nome": "Português" },
    { "codigo": "19", "nome": "Matemática A" }
    // ... todas as 21 provas
  ],
  "distritos": [
    "Aveiro", "Beja", "Braga", "Bragança", "Castelo Branco",
    "Coimbra", "Évora", "Faro", "Guarda", "Leiria",
    "Lisboa", "Portalegre", "Porto", "Santarém", "Setúbal",
    "Viana do Castelo", "Vila Real", "Viseu",
    "R.A. Açores", "R.A. Madeira"
  ],
  "cursos": [
    {
      "nome": "Engenharia Informática",
      "instituicao": "Instituto Superior Técnico - Universidade de Lisboa",
      "tipo": "Público",
      "subtipo": "Universitário",
      "distrito": "Lisboa",
      "grau": "Licenciatura",
      "provasIngresso": [
        {
          "conjuntoId": 1,
          "obrigatorias": 1,
          "opcoes": ["19"]
        },
        {
          "conjuntoId": 2,
          "obrigatorias": 1,
          "opcoes": ["07", "16"]
        }
      ],
      "vagas": 135
    }
  ]
}
```

A estrutura `provasIngresso` suporta o modelo real da DGES onde um curso pode exigir combinações de provas (e.g., "Matemática A **E** uma de: Física e Química **OU** Biologia e Geologia").

---

## Funcionalidades da Interface

### 1. Seleção de Provas de Ingresso (input principal)
- Lista de checkboxes com todas as 21 provas de ingresso
- Agrupadas por área (Ciências, Línguas, Humanidades, etc.)
- O utilizador seleciona as provas que realizou/vai realizar
- Pesquisa rápida para filtrar provas por nome

### 2. Filtros Laterais
- **Distrito**: Dropdown multi-select com os 20 distritos/regiões
- **Tipo de ensino**: Checkboxes (Público / Privado)
- **Subtipo**: Checkboxes (Universitário / Politécnico)
- **Grau**: Checkboxes (Licenciatura / Mestrado Integrado)

### 3. Lista de Resultados
- Cards com informação de cada curso compatível
- Cada card mostra: nome do curso, instituição, distrito, tipo, grau, vagas, provas exigidas
- Ordenação por: nome do curso, instituição, distrito, n.º de vagas
- Contador de resultados encontrados

### 4. UI/UX
- Design responsivo (mobile-first)
- Cores e layout limpos, profissionais
- Sem dependências externas (sem CDN, sem frameworks CSS)
- Funciona 100% offline após carregamento inicial

---

## Scraper Python (`scraper/scraper.py`)

### Estratégia de recolha
1. Aceder ao índice de cursos por instituição: `dges.gov.pt/guias/indest.asp`
2. Para cada instituição, recolher a lista de cursos
3. Para cada curso, aceder à página de detalhe: `dges.gov.pt/guias/detcursopi.asp?codc=XXXX&code=YYYY`
4. Extrair: nome do curso, provas de ingresso, vagas, classificações mínimas
5. Gerar o ficheiro `data/cursos.json`

### Componentes
- `requests` + `BeautifulSoup` para HTTP e parsing HTML
- Rate limiting (1-2 req/s) para não sobrecarregar o servidor
- Cache local para retomas
- Logging de progresso

### Dados iniciais
- Para a primeira versão, incluir um dataset representativo compilado manualmente com ~200 cursos reais das principais universidades portuguesas
- O scraper será a ferramenta para atualizar/expandir os dados futuramente

---

## Passos de Implementação

### Passo 1: Estrutura base e dados
- [ ] Criar estrutura de diretórios
- [ ] Compilar dataset JSON com ~200 cursos reais portugueses
- [ ] Incluir todas as 21 provas de ingresso com códigos oficiais
- [ ] Incluir cursos de múltiplas instituições, distritos e tipos

### Passo 2: HTML e layout
- [ ] Criar `index.html` com estrutura semântica
- [ ] Secção de seleção de provas (checkboxes agrupados)
- [ ] Painel de filtros (distrito, tipo, subtipo, grau)
- [ ] Área de resultados com cards
- [ ] Header e footer informativos

### Passo 3: CSS e design responsivo
- [ ] Criar `css/style.css` com design limpo e moderno
- [ ] Layout responsivo com CSS Grid/Flexbox
- [ ] Mobile-first (funcional em telemóveis)
- [ ] Esquema de cores profissional
- [ ] Estados interativos (hover, focus, active)

### Passo 4: JavaScript e lógica
- [ ] Carregar e parsear `cursos.json`
- [ ] Lógica de matching: dado um conjunto de provas selecionadas, encontrar cursos compatíveis
- [ ] Implementar filtros (distrito, tipo, subtipo, grau)
- [ ] Renderizar resultados como cards
- [ ] Ordenação de resultados
- [ ] Contador de resultados
- [ ] Estado vazio / sem resultados

### Passo 5: Scraper Python
- [ ] Criar `scraper/scraper.py` com lógica de recolha
- [ ] Criar `scraper/requirements.txt`
- [ ] Testar com um subconjunto de instituições

### Passo 6: Polimento
- [ ] Testar em diferentes browsers
- [ ] Testar responsividade
- [ ] Optimizar performance (lazy rendering se necessário)
- [ ] Validar dados contra site da DGES

---

## Lógica de Matching (Algoritmo Core)

O utilizador seleciona as provas que fez/vai fazer. Um curso é compatível se **todas** as suas exigências forem satisfeitas:

```
Para cada curso:
  Para cada conjunto de provas exigido:
    Verificar se o utilizador tem pelo menos N provas
    do conjunto de opções (onde N = obrigatorias)

  Se TODOS os conjuntos forem satisfeitos → curso compatível
```

Exemplo: Engenharia Informática no IST exige:
- Conjunto 1: 1 de [Matemática A] → utilizador precisa de Matemática A
- Conjunto 2: 1 de [Física e Química, Matemática] → utilizador precisa de uma destas

Se o utilizador selecionou "Matemática A" e "Física e Química" → curso é compatível.

---

## Notas

- **Fonte de dados**: DGES (dges.gov.pt/guias/) - dados públicos sobre acesso ao ensino superior
- **Atualização**: Os dados mudam anualmente; o scraper permite atualização
- **Limitação**: A DGES não disponibiliza API oficial; os dados são recolhidos do portal web
- **Licença**: Apache 2.0 (conforme LICENSE existente)
