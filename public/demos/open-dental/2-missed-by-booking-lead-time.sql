/* Missed and cancelled appointments by how far ahead they were booked */
SET @FromDate='2026-10-01', @ToDate='2026-12-31';  /* Appointment date range. Use past dates only. */
SET @HygieneOnly='';  /* Enter 'Yes' to count only appointments flagged as hygiene */
/* Read-only. One line per lead-time group, in days between booking that time slot and the slot itself.
   Assumption: an appointment that was broken and later moved counts in BOTH places: once as missed or cancelled
   on the old date, once by what happened on the new date. Each date has its own lead time.
   Missed and Cancelled come from the appointment history (entries made when staff break an appointment).
   Appointments that staff dragged to another day without breaking them are not counted as broken.
   Appointments with no booking date on record, for example converted ones, are shown in a group of their own. */
SELECT
  CASE t.Bucket WHEN 1 THEN 'Same day' WHEN 2 THEN '1-7 days' WHEN 3 THEN '8-30 days'
    WHEN 4 THEN '31-90 days' WHEN 5 THEN '91-180 days' WHEN 6 THEN 'Over 180 days' ELSE 'Booking date not recorded' END AS 'BookedAhead',
  COUNT(*) AS 'Slots',
  SUM(t.Outcome='Complete') AS 'Completed',
  SUM(t.Outcome='Missed') AS 'Missed',
  SUM(t.Outcome='Cancelled') AS 'Cancelled',
  ROUND(100*SUM(t.Outcome='Missed')/COUNT(*),1) AS 'MissedPct',
  ROUND(100*SUM(t.Outcome<>'Complete')/COUNT(*),1) AS 'MissedOrCancelledPct'
FROM (
  SELECT s.Outcome,
    CASE WHEN s.LeadDays>36500 THEN 7 /*Open Dental stores a missing date as 0001-01-01*/
      WHEN s.LeadDays<=0 THEN 1 WHEN s.LeadDays<=7 THEN 2 WHEN s.LeadDays<=30 THEN 3
      WHEN s.LeadDays<=90 THEN 4 WHEN s.LeadDays<=180 THEN 5 ELSE 6 END AS Bucket
  FROM (
    SELECT o.AptNum, o.AptDateTime, o.Outcome,
      DATEDIFF(o.AptDateTime, COALESCE(
        /* First time the appointment was put on this exact slot */
        (SELECT MIN(hb.HistDateTStamp) FROM histappointment hb
          WHERE hb.AptNum=o.AptNum AND hb.AptDateTime=o.AptDateTime AND hb.AptStatus=1 /*Scheduled*/),
        o.CreatedAt)) AS LeadDays
    FROM (
      /* Slots that were kept */
      SELECT a.AptNum, a.AptDateTime, 'Complete' AS Outcome, a.SecDateTEntry AS CreatedAt
      FROM appointment a
      WHERE a.AptStatus=2 /*Complete*/
        AND a.AptDateTime>=@FromDate AND a.AptDateTime<@ToDate + INTERVAL 1 DAY
        AND (@HygieneOnly<>'Yes' OR a.IsHygiene=1)
      UNION ALL
      /* Slots that were broken; a slot broken twice counts once, missed wins over cancelled */
      SELECT h.AptNum, h.AptDateTime, IF(MIN(h.HistApptAction)=2,'Missed','Cancelled'), MIN(h.SecDateTEntry)
      FROM histappointment h
      LEFT JOIN appointment kept ON kept.AptNum=h.AptNum AND kept.AptStatus=2 AND kept.AptDateTime=h.AptDateTime
      WHERE h.HistApptAction IN(2,3) /*Missed, Cancelled*/
        AND h.AptDateTime>=@FromDate AND h.AptDateTime<@ToDate + INTERVAL 1 DAY
        AND (@HygieneOnly<>'Yes' OR h.IsHygiene=1)
        AND kept.AptNum IS NULL
      GROUP BY h.AptNum, h.AptDateTime
    ) o
  ) s
) t
GROUP BY t.Bucket
ORDER BY t.Bucket;
