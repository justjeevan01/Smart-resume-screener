import io
import re
from typing import Tuple, Dict, Any, Optional
from pypdf import PdfReader
import pdfplumber

class ResumeParserService:
    @staticmethod
    def clean_text(text: str) -> str:
        """Standardize text, clean weird unicode, strip redundant blank lines."""
        if not text:
            return ""
        # Remove null bytes
        text = text.replace('\x00', '')
        # Replace non-breaking spaces
        text = text.replace('\xa0', ' ')
        # Standardize bullet characters
        text = re.sub(r'[\u2022\u2023\u25E6\u2043\u2219•▪★●✓✔-]', ' - ', text)
        # Normalize whitespace while preserving line structure
        lines = [re.sub(r'[ \t]+', ' ', line).strip() for line in text.splitlines()]
        # Remove consecutive empty lines
        cleaned_lines = []
        for line in lines:
            if line or (cleaned_lines and cleaned_lines[-1] != ""):
                cleaned_lines.append(line)
        return "\n".join(cleaned_lines).strip()

    @classmethod
    def parse_pdf(cls, file_bytes: bytes) -> str:
        """Extract text from PDF using pypdf with fallback to pdfplumber."""
        extracted_text = ""
        try:
            reader = PdfReader(io.BytesIO(file_bytes))
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    extracted_text += page_text + "\n"
        except Exception as e:
            extracted_text = ""

        # Fallback to pdfplumber if pypdf returned minimal text (e.g. complex tables or encoding)
        if len(extracted_text.strip()) < 50:
            try:
                with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                    pages_text = []
                    for page in pdf.pages:
                        t = page.extract_text()
                        if t:
                            pages_text.append(t)
                    if pages_text:
                        extracted_text = "\n".join(pages_text)
            except Exception:
                pass

        return cls.clean_text(extracted_text)

    @classmethod
    def parse_text(cls, file_bytes: bytes) -> str:
        """Parse raw text / markdown bytes using UTF-8 or Latin-1."""
        try:
            raw = file_bytes.decode('utf-8')
        except UnicodeDecodeError:
            try:
                raw = file_bytes.decode('latin-1')
            except Exception:
                raw = file_bytes.decode('utf-8', errors='ignore')
        return cls.clean_text(raw)

    @classmethod
    def parse_file(cls, filename: str, file_bytes: bytes) -> str:
        """Dispatch based on extension."""
        ext = filename.lower().split('.')[-1] if '.' in filename else ''
        if ext == 'pdf':
            return cls.parse_pdf(file_bytes)
        elif ext in ['txt', 'md', 'text', 'rtf']:
            return cls.parse_text(file_bytes)
        else:
            # Attempt pdf then text fallback
            text = cls.parse_pdf(file_bytes)
            if not text:
                text = cls.parse_text(file_bytes)
            return text
