/* How long claims wait before they are sent, by clinic and treating provider */
SET @FromDate='2026-10-01', @ToDate='2026-12-31';  /* Date of service range */
SET @SlowDays=7;  /* A claim sent more than this many days after treatment counts as slow */
/* Read-only. One line per clinic and treating provider, most unsent money first.
   Assumption: the FIRST time a claim was sent is what counts, so a corrected and resent claim is not reported as slow.
   Primary claims only. Preauthorizations are left out. Work with no claim at all is not here: use the standard
   "Procedures Not Billed to Insurance" report for that. */
SELECT
  IF(t.ClinicNum=0,'(no clinic)',cl.Abbr) AS 'Clinic',
  pr.Abbr AS 'Provider',
  COUNT(*) AS 'Claims',
  SUM(t.DaysToSend IS NOT NULL) AS 'Sent',
  ROUND(AVG(t.DaysToSend),1) AS 'AvgDaysToSend',
  MAX(t.DaysToSend) AS 'SlowestDays',
  SUM(COALESCE(t.DaysToSend>@SlowDays,0)) AS 'SentSlow',
  SUM(t.DaysToSend IS NULL) AS 'NotSentYet',
  ROUND(SUM(IF(t.DaysToSend IS NULL,t.ClaimFee,0)),2) AS '$NotSentYet',
  MAX(IF(t.DaysToSend IS NULL,DATEDIFF(CURDATE(),t.DateService),NULL)) AS 'OldestUnsentDays'
FROM (
  SELECT c.ClinicNum, c.ProvTreat, c.ClaimFee, c.DateService,
    IF(c.ClaimStatus IN('S','R'),
      GREATEST(0,DATEDIFF(IF(c.DateSentOrig>'1880-01-01',c.DateSentOrig,c.DateSent),c.DateService)),
      NULL) AS DaysToSend
  FROM claim c
  WHERE c.ClaimType='P' AND c.DateService BETWEEN @FromDate AND @ToDate
) t
LEFT JOIN clinic cl ON cl.ClinicNum=t.ClinicNum
LEFT JOIN provider pr ON pr.ProvNum=t.ProvTreat
GROUP BY t.ClinicNum, cl.Abbr, t.ProvTreat, pr.Abbr
ORDER BY `$NotSentYet` DESC, `AvgDaysToSend` DESC;
