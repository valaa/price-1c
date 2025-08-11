# Project

- Backend: FastAPI in `backend/`
- Frontend: React in `frontend/`

Sales ingestion:
- Place XLSX files into `/app/uploads/sales` in container (or mirror in `/workspace/uploads/sales` during dev).
- Trigger scan: POST `/api/sales/scan`.

Frontend expects `REACT_APP_BACKEND_URL` configured.
