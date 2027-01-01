/* Primary insurance has paid, secondary insurance was never billed */
SET @FromDate='2026-07-01', @ToDate='2026-12-31';  /* Date of service range */
SET @FilingLimitDays=365;  /* Secondary carrier's filing limit in days, counted from the date of service. Check your contracts. */
SET @MinRemaining=1.00;    /* Hide lines where less than this amount is still open after the primary */
/* Read-only. One line per primary claim and secondary plan.
   Assumption: only patients whose SECONDARY PLAN IS ON FILE TODAY are found, and the plan must have been in force on the date of service.
   Procedures marked "Do Not Bill to Ins" for the secondary plan are left out. Medical plans are left out. */
SELECT
  x.PatNum,
  x.DateService,
  x.PrimaryReceived,
  x.SecondaryCarrier,
  IF(x.SecStatus='', 'No secondary claim', CONCAT('Created, not sent (', x.SecStatus, ')')) AS 'Problem',
  COUNT(*) AS 'Procs',
  ROUND(SUM(x.Fee),2) AS '$Billed',
  ROUND(SUM(x.PriPaid),2) AS '$PrimaryPaid',
  ROUND(SUM(x.Fee-x.PriPaid-x.PriWriteOff),2) AS '$StillOpen',
  DATEDIFF(x.DateService + INTERVAL @FilingLimitDays DAY, CURDATE()) AS 'DaysLeftToFile'
FROM (
  SELECT
    p.*,
    ca.CarrierName AS SecondaryCarrier,
    /* Status letter of a secondary claim that exists but has not gone out; blank if there is no claim at all */
    COALESCE((
      SELECT MAX(c2.ClaimStatus)
      FROM claimproc cp2
      INNER JOIN claim c2 ON c2.ClaimNum=cp2.ClaimNum
      WHERE cp2.ProcNum=p.ProcNum AND c2.InsSubNum=pp.InsSubNum AND c2.ClaimType<>'PreAuth'
    ),'') AS SecStatus
  FROM (
    /* What the primary did, per procedure. Supplemental payments are added to the first one. */
    SELECT c.ClaimNum, c.PatNum, c.InsSubNum, c.DateService, c.DateReceived AS PrimaryReceived, cp.ProcNum,
      MAX(cp.FeeBilled) AS Fee, SUM(cp.InsPayAmt) AS PriPaid, SUM(GREATEST(cp.WriteOff,0)) AS PriWriteOff
    FROM claim c
    INNER JOIN claimproc cp ON cp.ClaimNum=c.ClaimNum AND cp.Status IN(1,4) /*Received, Supplemental*/ AND cp.ProcNum<>0
    WHERE c.DateService BETWEEN @FromDate AND @ToDate
      AND c.ClaimType='P' AND c.ClaimStatus='R'
    GROUP BY c.ClaimNum, c.PatNum, c.InsSubNum, c.DateService, c.DateReceived, cp.ProcNum
  ) p
  INNER JOIN procedurelog pl ON pl.ProcNum=p.ProcNum AND pl.ProcStatus=2 /*Complete*/
  INNER JOIN patplan pp ON pp.PatNum=p.PatNum AND pp.Ordinal=2 AND pp.InsSubNum<>p.InsSubNum
  INNER JOIN inssub isub ON isub.InsSubNum=pp.InsSubNum
    AND isub.DateEffective<=p.DateService
    AND (isub.DateTerm<'1880-01-01' /*no end date*/ OR isub.DateTerm>=p.DateService)
  INNER JOIN insplan ip ON ip.PlanNum=isub.PlanNum AND ip.IsMedical=0
  INNER JOIN carrier ca ON ca.CarrierNum=ip.CarrierNum
  WHERE NOT EXISTS (
      SELECT 1 FROM claimproc cpn
      WHERE cpn.ProcNum=p.ProcNum AND cpn.InsSubNum=pp.InsSubNum AND cpn.NoBillIns=1
    )
    /* Already sent or received: nothing to do */
    AND NOT EXISTS (
      SELECT 1 FROM claimproc cps
      INNER JOIN claim cs ON cs.ClaimNum=cps.ClaimNum
      WHERE cps.ProcNum=p.ProcNum AND cs.InsSubNum=pp.InsSubNum
        AND cs.ClaimType<>'PreAuth' AND cs.ClaimStatus IN('S','R')
    )
) x
GROUP BY x.ClaimNum, x.PatNum, x.DateService, x.PrimaryReceived, x.SecondaryCarrier, x.SecStatus
HAVING SUM(x.Fee-x.PriPaid-x.PriWriteOff)>=@MinRemaining
ORDER BY DaysLeftToFile, `$StillOpen` DESC;
