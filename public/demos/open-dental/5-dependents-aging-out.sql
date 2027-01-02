/* Children about to age out of a parent's plan, with planned treatment that is not booked */
SET @AgeLimit=26;     /* Age at which the plan stops covering a child. Dental plans differ: 19, 23, 25 and 26 all occur. */
SET @DaysAhead=120;   /* How far ahead to look for that birthday */
/* Read-only. One line per patient, soonest birthday first.
   Assumption: the birthday is used as the last day of coverage. Some plans run to the end of that month or year, so check the plan.
   Only patients whose relationship to the subscriber is Child or Dependent. Disabled dependents are left out,
   because plans may keep covering them. Planned treatment counts as booked only if it is on a Scheduled appointment from today on. */
SELECT
  k.PatNum,
  k.AgesOutOn,
  DATEDIFF(k.AgesOutOn,CURDATE()) AS 'DaysLeft',
  k.Carriers,
  ROUND(SUM(tp.Fee),2) AS '$Planned',
  ROUND(SUM(IF(tp.IsBooked=1,0,tp.Fee)),2) AS '$NotBooked',
  SUM(tp.IsBooked=0) AS 'ProcsNotBooked',
  (SELECT MIN(a.AptDateTime) FROM appointment a
    WHERE a.PatNum=k.PatNum AND a.AptStatus=1 AND a.AptDateTime>=CURDATE()) AS 'NextAppt',
  k.WirelessPhone
FROM (
  SELECT p.PatNum, p.WirelessPhone, p.Birthdate + INTERVAL @AgeLimit YEAR AS AgesOutOn,
    GROUP_CONCAT(DISTINCT ca.CarrierName ORDER BY ca.CarrierName SEPARATOR ', ') AS Carriers
  FROM patient p
  INNER JOIN patplan pp ON pp.PatNum=p.PatNum AND pp.Relationship IN(2,8) /*Child, Dependent*/
  INNER JOIN inssub isub ON isub.InsSubNum=pp.InsSubNum
    AND (isub.DateTerm<'1880-01-01' /*no end date*/ OR isub.DateTerm>=CURDATE())
  INNER JOIN insplan ip ON ip.PlanNum=isub.PlanNum AND ip.IsMedical=0
  INNER JOIN carrier ca ON ca.CarrierNum=ip.CarrierNum
  WHERE p.PatStatus=0 /*Patient*/
    AND p.Birthdate BETWEEN CURDATE() - INTERVAL @AgeLimit YEAR
      AND CURDATE() + INTERVAL @DaysAhead DAY - INTERVAL @AgeLimit YEAR
    AND p.Birthdate>'1880-01-01' /*birthdate filled in*/
  GROUP BY p.PatNum, p.WirelessPhone, p.Birthdate
) k
INNER JOIN (
  SELECT pl.PatNum, pl.ProcFee*(pl.UnitQty+pl.BaseUnits) AS Fee, IF(ap.AptNum IS NULL,0,1) AS IsBooked
  FROM procedurelog pl
  LEFT JOIN appointment ap ON ap.AptNum=pl.AptNum AND pl.AptNum<>0
    AND ap.AptStatus=1 /*Scheduled*/ AND ap.AptDateTime>=CURDATE()
  WHERE pl.ProcStatus=1 /*Treatment planned*/
) tp ON tp.PatNum=k.PatNum
GROUP BY k.PatNum, k.AgesOutOn, k.Carriers, k.WirelessPhone
HAVING SUM(tp.IsBooked=0)>0
ORDER BY k.AgesOutOn, `$NotBooked` DESC;
