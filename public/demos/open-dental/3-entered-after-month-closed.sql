/* Entries dated in a closed month but keyed in after the month was closed */
SET @FromDate='2026-11-01', @ToDate='2026-11-30';  /* The closed month */
SET @ClosedOn='2026-12-03';  /* The last day you worked on that month. Anything entered later is listed. */
/* Read-only. One line per entry, largest effect first. Explains why last month's totals no longer match your printout.
   Assumption: "entered" is the date Open Dental stamped by itself, which users cannot edit.
   For procedures it is the date the procedure was set complete, and User is who first created the line, not necessarily who completed it.
   Not shown: entries that were deleted, or old entries whose amount was edited. Those are only in the Audit Trail.
   Insurance write-offs are not included. An entry with no entry date on record cannot be judged and is not listed. */
SELECT e.EntryType, e.DateOnBooks, e.DateEntered,
  DATEDIFF(e.DateEntered,@ToDate) AS 'DaysAfterMonthEnd',
  e.PatNum, e.Detail, ROUND(e.Amount,2) AS '$Amount',
  COALESCE(u.UserName,'(not recorded)') AS 'User'
FROM (
  SELECT 'Production' AS EntryType, pl.ProcDate AS DateOnBooks, pl.DateEntryC AS DateEntered, pl.PatNum,
    pc.ProcCode AS Detail, pl.ProcFee*(pl.UnitQty+pl.BaseUnits) AS Amount, pl.SecUserNumEntry AS UserNum
  FROM procedurelog pl
  INNER JOIN procedurecode pc ON pc.CodeNum=pl.CodeNum
  WHERE pl.ProcStatus=2 /*Complete*/ AND pl.ProcDate BETWEEN @FromDate AND @ToDate AND pl.DateEntryC>@ClosedOn
  UNION ALL
  SELECT 'Adjustment', adj.AdjDate, adj.DateEntry, adj.PatNum, d.ItemName, adj.AdjAmt, adj.SecUserNumEntry
  FROM adjustment adj
  LEFT JOIN definition d ON d.DefNum=adj.AdjType
  WHERE adj.AdjDate BETWEEN @FromDate AND @ToDate AND adj.DateEntry>@ClosedOn
  UNION ALL
  SELECT 'Patient payment', pay.PayDate, pay.DateEntry, pay.PatNum, d.ItemName, pay.PayAmt, pay.SecUserNumEntry
  FROM payment pay
  LEFT JOIN definition d ON d.DefNum=pay.PayType
  WHERE pay.PayType<>0 /*0=income transfer, moves no money*/
    AND pay.PayDate BETWEEN @FromDate AND @ToDate AND pay.DateEntry>@ClosedOn
  UNION ALL
  /* One line per insurance check; a check can cover many patients, so no patient is shown */
  SELECT 'Insurance payment', cpay.CheckDate, cpay.SecDateEntry, 0, cpay.CarrierName, cpay.CheckAmt, cpay.SecUserNumEntry
  FROM claimpayment cpay
  WHERE cpay.CheckDate BETWEEN @FromDate AND @ToDate AND cpay.SecDateEntry>@ClosedOn
) e
LEFT JOIN userod u ON u.UserNum=e.UserNum
ORDER BY ABS(e.Amount) DESC, e.DateEntered;
