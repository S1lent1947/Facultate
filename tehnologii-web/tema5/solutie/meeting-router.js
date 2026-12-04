import { Router } from "express";

export function createMeetingRouter({ store }) {
  const router = Router();

  // GET /api/meetings?sort=title&order=asc|desc
  router.get("/", (request, response) => {
    const { sort = "title", order = "asc" } = request.query;
    // Valorile repetate (?order=asc&order=desc) sau structurate (?sort[0]=title)
    // ajung aici ca array/obiect, deci nu sunt egale cu un string si sunt respinse.
    if (sort !== "title" || (order !== "asc" && order !== "desc")) {
      return response.status(400).json({
        error: { code: "invalid_sort", message: "Use sort=title and order=asc or desc" },
      });
    }
    // Sortam o copie: colectia din stocare ramane in ordinea ei.
    const meetings = [...store.list()];
    // Defect 4: ordinea ceruta trebuie aplicata. -1 inverseaza comparatia pentru desc;
    // titlurile egale dau 0 in ambele directii, deci pastreaza ordinea stocata (sort e stabil).
    const direction = order === "desc" ? -1 : 1;
    meetings.sort((a, b) => direction * (a.title < b.title ? -1 : a.title > b.title ? 1 : 0));
    return response.json({ data: meetings });
  });

  // GET /api/meetings/:meetingId
  router.get("/:meetingId", (request, response) => {
    const meeting = store.find(request.params.meetingId);
    // Defect 1: ramura pentru intalnirea lipsa trebuie sa trimita si ea un raspuns.
    if (!meeting) {
      return response.status(404).json({
        error: { code: "meeting_not_found", message: "Meeting not found" },
      });
    }
    // Defect 3: succesul foloseste aceeasi forma ca lista si acceptarea.
    return response.json({ data: meeting });
  });

  // POST /api/meetings/:meetingId/accept
  router.post("/:meetingId/accept", (request, response) => {
    const meeting = store.find(request.params.meetingId);
    if (!meeting) {
      return response.status(404).json({
        error: { code: "meeting_not_found", message: "Meeting not found" },
      });
    }
    // Defect 2: un conflict este o eroare a clientului (4xx), nu un succes (200).
    if (meeting.accepted) {
      return response.status(409).json({
        error: { code: "already_accepted", message: "Invitation already accepted" },
      });
    }
    return response.json({ data: store.accept(meeting.id) });
  });

  return router;
}
