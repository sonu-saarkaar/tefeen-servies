FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    FLASK_DEBUG=0 \
    PORT=5000

WORKDIR /app

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY backend ./backend
COPY database ./database
COPY frontend/templates ./frontend/templates
COPY frontend/static ./frontend/static
COPY ["Item photos", "./Item photos"]

EXPOSE 5000

CMD ["sh", "-c", "gunicorn --chdir backend --bind 0.0.0.0:${PORT:-5000} --workers 1 --threads 8 --timeout 120 wsgi:app"]
