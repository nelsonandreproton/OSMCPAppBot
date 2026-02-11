#!/usr/bin/env python3
"""
Scraper para recolha de dados de cursos superiores do portal DGES.
Acede ao site dges.gov.pt/guias/ e extrai informação sobre cursos,
instituições e provas de ingresso.

Uso:
    python scraper.py [--output ../data/cursos.json] [--delay 1.5]

Nota: Este scraper deve ser usado de forma responsável, respeitando
os termos de utilização do site da DGES e com intervalos entre pedidos.
"""

import argparse
import json
import logging
import os
import re
import sys
import time
from datetime import date
from urllib.parse import urljoin

try:
    import requests
    from bs4 import BeautifulSoup
except ImportError:
    print("Dependências em falta. Instalar com: pip install -r requirements.txt")
    sys.exit(1)

BASE_URL = "https://www.dges.gov.pt/guias/"
INDEST_URL = urljoin(BASE_URL, "indest.asp")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; DGESScraper/1.0; educational purposes)",
    "Accept": "text/html,application/xhtml+xml",
    "Accept-Language": "pt-PT,pt;q=0.9",
}

PROVAS = [
    {"codigo": "01", "nome": "Alemão", "grupo": "Línguas"},
    {"codigo": "02", "nome": "Biologia e Geologia", "grupo": "Ciências"},
    {"codigo": "03", "nome": "Desenho", "grupo": "Artes"},
    {"codigo": "04", "nome": "Economia", "grupo": "Economia e Social"},
    {"codigo": "05", "nome": "Espanhol", "grupo": "Línguas"},
    {"codigo": "06", "nome": "Filosofia", "grupo": "Humanidades"},
    {"codigo": "07", "nome": "Física e Química", "grupo": "Ciências"},
    {"codigo": "08", "nome": "Francês", "grupo": "Línguas"},
    {"codigo": "09", "nome": "Geografia", "grupo": "Humanidades"},
    {"codigo": "10", "nome": "Geometria Descritiva", "grupo": "Artes"},
    {"codigo": "11", "nome": "História", "grupo": "Humanidades"},
    {"codigo": "12", "nome": "História da Cultura e das Artes", "grupo": "Artes"},
    {"codigo": "13", "nome": "Inglês", "grupo": "Línguas"},
    {"codigo": "14", "nome": "Latim", "grupo": "Línguas"},
    {"codigo": "15", "nome": "Literatura Portuguesa", "grupo": "Humanidades"},
    {"codigo": "16", "nome": "Matemática", "grupo": "Ciências"},
    {"codigo": "17", "nome": "Matemática Aplicada às Ciências Sociais", "grupo": "Economia e Social"},
    {"codigo": "18", "nome": "Português", "grupo": "Humanidades"},
    {"codigo": "19", "nome": "Matemática A", "grupo": "Ciências"},
    {"codigo": "20", "nome": "Mandarim", "grupo": "Línguas"},
    {"codigo": "21", "nome": "Italiano", "grupo": "Línguas"},
]

PROVA_NOME_TO_CODIGO = {p["nome"].lower(): p["codigo"] for p in PROVAS}

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger(__name__)


class DGESScraper:
    """Scraper para o portal de cursos da DGES."""

    def __init__(self, delay=1.5):
        self.session = requests.Session()
        self.session.headers.update(HEADERS)
        self.delay = delay
        self.cache_dir = os.path.join(os.path.dirname(__file__), ".cache")
        os.makedirs(self.cache_dir, exist_ok=True)

    def _fetch(self, url):
        """Faz um pedido HTTP com cache local e rate limiting."""
        cache_key = re.sub(r"[^\w]", "_", url)
        cache_path = os.path.join(self.cache_dir, cache_key + ".html")

        if os.path.exists(cache_path):
            logger.debug("Cache hit: %s", url)
            with open(cache_path, "r", encoding="utf-8", errors="replace") as f:
                return f.read()

        logger.info("Fetching: %s", url)
        time.sleep(self.delay)

        try:
            resp = self.session.get(url, timeout=30)
            resp.raise_for_status()
            content = resp.content.decode("utf-8", errors="replace")

            with open(cache_path, "w", encoding="utf-8") as f:
                f.write(content)

            return content
        except requests.RequestException as e:
            logger.error("Erro ao aceder %s: %s", url, e)
            return None

    def _parse_html(self, html):
        """Cria um objecto BeautifulSoup."""
        return BeautifulSoup(html, "lxml")

    def get_instituicoes(self):
        """Extrai lista de instituições do índice."""
        html = self._fetch(INDEST_URL)
        if not html:
            return []

        soup = self._parse_html(html)
        instituicoes = []

        for link in soup.select("a[href*='indcurso.asp']"):
            href = link.get("href", "")
            nome = link.get_text(strip=True)
            if nome:
                full_url = urljoin(BASE_URL, href)
                instituicoes.append({"nome": nome, "url": full_url})

        logger.info("Encontradas %d instituições", len(instituicoes))
        return instituicoes

    def get_cursos_instituicao(self, inst_url, inst_nome):
        """Extrai lista de cursos de uma instituição."""
        html = self._fetch(inst_url)
        if not html:
            return []

        soup = self._parse_html(html)
        cursos = []

        for link in soup.select("a[href*='detcursopi.asp']"):
            href = link.get("href", "")
            nome_curso = link.get_text(strip=True)
            if nome_curso and href:
                full_url = urljoin(BASE_URL, href)
                cursos.append({
                    "nome": nome_curso,
                    "url": full_url,
                    "instituicao": inst_nome,
                })

        logger.info("  %s: %d cursos", inst_nome[:50], len(cursos))
        return cursos

    def get_detalhes_curso(self, curso_url):
        """Extrai detalhes de um curso individual."""
        html = self._fetch(curso_url)
        if not html:
            return {}

        soup = self._parse_html(html)
        detalhes = {}

        # Extrair informação das tabelas da página de detalhe
        text = soup.get_text(" ", strip=True)

        # Tentar extrair tipo (Público/Privado)
        if "Público" in text or "Publico" in text:
            detalhes["tipo"] = "Público"
        elif "Privado" in text:
            detalhes["tipo"] = "Privado"

        # Tentar extrair subtipo
        if "Universitário" in text or "Universitario" in text:
            detalhes["subtipo"] = "Universitário"
        elif "Politécnico" in text or "Politecnico" in text:
            detalhes["subtipo"] = "Politécnico"

        # Tentar extrair grau
        if "Mestrado Integrado" in text:
            detalhes["grau"] = "Mestrado Integrado"
        elif "Licenciatura" in text:
            detalhes["grau"] = "Licenciatura"

        # Extrair vagas
        vagas_match = re.search(r"Vagas[:\s]*(\d+)", text, re.IGNORECASE)
        if vagas_match:
            detalhes["vagas"] = int(vagas_match.group(1))

        # Extrair provas de ingresso
        detalhes["provasIngresso"] = self._parse_provas(soup, text)

        # Extrair distrito (do endereço ou localização)
        detalhes["distrito"] = self._extract_distrito(soup, text)

        return detalhes

    def _parse_provas(self, soup, text):
        """Tenta extrair provas de ingresso da página de detalhe."""
        provas_grupos = []

        # Procurar padrões comuns na estrutura da DGES
        # As provas aparecem tipicamente em tabelas ou listas
        # com formato "Uma das seguintes provas: X ou Y"
        for prova_nome, prova_cod in PROVA_NOME_TO_CODIGO.items():
            if prova_nome in text.lower():
                logger.debug("  Prova encontrada: %s", prova_nome)

        # Nota: A estrutura exacta depende do HTML da DGES que pode variar.
        # Esta é uma implementação base que deve ser adaptada ao HTML real.
        return provas_grupos

    def _extract_distrito(self, soup, text):
        """Tenta extrair o distrito da página."""
        distritos = [
            "Aveiro", "Beja", "Braga", "Bragança", "Castelo Branco",
            "Coimbra", "Évora", "Faro", "Guarda", "Leiria",
            "Lisboa", "Portalegre", "Porto", "Santarém", "Setúbal",
            "Viana do Castelo", "Vila Real", "Viseu",
            "R.A. Açores", "R.A. Madeira",
        ]
        for distrito in distritos:
            if distrito in text:
                return distrito
        return ""

    def scrape_all(self):
        """Executa o scraping completo."""
        logger.info("Iniciando scraping do portal DGES...")

        instituicoes = self.get_instituicoes()
        all_cursos = []

        for inst in instituicoes:
            cursos = self.get_cursos_instituicao(inst["url"], inst["nome"])

            for curso in cursos:
                detalhes = self.get_detalhes_curso(curso["url"])
                curso_data = {
                    "nome": curso["nome"],
                    "instituicao": curso["instituicao"],
                    "tipo": detalhes.get("tipo", ""),
                    "subtipo": detalhes.get("subtipo", ""),
                    "distrito": detalhes.get("distrito", ""),
                    "grau": detalhes.get("grau", ""),
                    "provasIngresso": detalhes.get("provasIngresso", []),
                    "vagas": detalhes.get("vagas", 0),
                }
                all_cursos.append(curso_data)

        logger.info("Scraping completo. Total: %d cursos", len(all_cursos))
        return all_cursos

    def export_json(self, cursos, output_path):
        """Exporta os dados para JSON."""
        result = {
            "metadata": {
                "ano": "2025/2026",
                "fonte": "DGES - dges.gov.pt",
                "atualizado": date.today().isoformat(),
                "nota": "Dados recolhidos automaticamente do portal DGES.",
            },
            "provas": PROVAS,
            "cursos": cursos,
        }

        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)

        logger.info("Dados exportados para %s", output_path)


def main():
    parser = argparse.ArgumentParser(
        description="Scraper de cursos superiores do portal DGES"
    )
    parser.add_argument(
        "--output",
        default=os.path.join(os.path.dirname(__file__), "..", "data", "cursos.json"),
        help="Caminho do ficheiro JSON de saída",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=1.5,
        help="Intervalo entre pedidos em segundos (default: 1.5)",
    )
    args = parser.parse_args()

    scraper = DGESScraper(delay=args.delay)
    cursos = scraper.scrape_all()

    if cursos:
        scraper.export_json(cursos, args.output)
        print(f"Concluído! {len(cursos)} cursos exportados para {args.output}")
    else:
        print("Nenhum curso encontrado. Verifique a conectividade e o site da DGES.")


if __name__ == "__main__":
    main()
