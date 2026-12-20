# Инструкции для GitHub Copilot

Полный контекст проекта, правила и ловушки описаны в файле [AGENTS.md](../AGENTS.md) в корне репозитория. Прочитай его перед любой работой с кодом.

Кратко:
- Отвечай на русском, просто и по шагам.
- Команды запускай из папки `krtax`: `npm run dev`, `npm run lint`, `npm run build`.
- React 19 + Vite + Firebase, без TypeScript и роутера; вкладки переключаются состоянием `activeTab` в `src/App.jsx`.
- Новые поля или коллекции Firestore требуют правок в `firestore.rules`. Список админов дублируется в `src/admin/adminAccess.js` и `firestore.rules`.
- Не коммить, не пушь и не деплой без просьбы.
