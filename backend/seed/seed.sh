#!/usr/bin/env bash
# Nạp dữ liệu mẫu vào Postgres. Cần backend đã chạy một lần để Flyway tạo schema.
#   ./seed/seed.sh                      nạp tất cả: lessons, dictionary, vocabulary
#   ./seed/seed.sh lessons dictionary   chỉ nạp các phần được nêu
# Mặc định nạp vào container "postgres" của compose.yaml; đặt DATABASE_URL để nạp DB khác (cần psql).
# Chạy lại an toàn: mọi câu INSERT đều có ON CONFLICT.
set -euo pipefail
cd "$(dirname "$0")"

files_of() {
  case "$1" in
    lessons)    echo "lessons-1-topics-and-lessons.sql.gz lessons-2-sentences.sql.gz" ;;
    dictionary) echo "dictionary-words.sql.gz dictionary-pos-pronunciations.sql.gz" ;;
    vocabulary) echo "vocabulary-decks.sql.gz" ;;
    *) echo "Không có phần '$1'. Chọn: lessons, dictionary, vocabulary" >&2; exit 1 ;;
  esac
}

run_psql() {
  if [ -n "${DATABASE_URL:-}" ]; then
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q
  else
    docker compose -f ../compose.yaml exec -T postgres \
      psql -U lingualoop -d lingualoop -v ON_ERROR_STOP=1 -q
  fi
}

parts=("$@")
[ ${#parts[@]} -eq 0 ] && parts=(lessons dictionary vocabulary)

# Kiểm tra hết tên phần trước khi nạp, để gõ sai không bỏ dở giữa chừng.
for part in "${parts[@]}"; do files_of "$part" > /dev/null; done

for part in "${parts[@]}"; do
  for f in $(files_of "$part"); do
    echo "Nạp $f ..."
    gzip -dc "$f" | run_psql
  done
done
echo "Xong."
