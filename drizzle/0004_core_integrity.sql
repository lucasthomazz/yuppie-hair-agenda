-- Validate new writes without scanning or rewriting historical rows. Financial
-- totals remain transaction-level checks: imported refunds can precede receipts.
CREATE INDEX audit_appointment ON audit_records(salon_id,appointment_id,created_at);
--> statement-breakpoint
CREATE TRIGGER core_appointment_insert BEFORE INSERT ON appointments
WHEN typeof(NEW.price_cents)<>'integer' OR NEW.price_cents<0 OR NEW.price_cents>100000000
 OR typeof(NEW.duration)<>'integer' OR NEW.duration<5 OR NEW.duration>720
 OR typeof(NEW.start)<>'integer' OR typeof(NEW.end)<>'integer'
 OR NEW.start<0 OR NEW.end>1440 OR NEW.end<>NEW.start+NEW.duration
 OR NEW.lifecycle NOT IN ('booked','confirmed','ongoing','delayed','completed','no_show')
 OR NEW.status NOT IN ('scheduled','paid','cancelled') OR typeof(NEW.version)<>'integer' OR NEW.version<1
 OR NOT EXISTS(SELECT 1 FROM staff WHERE id=NEW.staff_id AND owner=NEW.owner)
BEGIN SELECT RAISE(ABORT,'CORE_INTEGRITY:appointment'); END;
--> statement-breakpoint
CREATE TRIGGER core_appointment_update BEFORE UPDATE OF price_cents,duration,start,end,lifecycle,status,version,staff_id,owner ON appointments
WHEN (NEW.price_cents IS NOT OLD.price_cents OR NEW.duration IS NOT OLD.duration
 OR NEW.start IS NOT OLD.start OR NEW.end IS NOT OLD.end OR NEW.lifecycle IS NOT OLD.lifecycle
 OR NEW.status IS NOT OLD.status OR NEW.staff_id IS NOT OLD.staff_id OR NEW.owner IS NOT OLD.owner)
 AND (typeof(NEW.price_cents)<>'integer' OR NEW.price_cents<0 OR NEW.price_cents>100000000
 OR typeof(NEW.duration)<>'integer' OR NEW.duration<5 OR NEW.duration>720
 OR typeof(NEW.start)<>'integer' OR typeof(NEW.end)<>'integer'
 OR NEW.start<0 OR NEW.end>1440 OR NEW.end<>NEW.start+NEW.duration
 OR NEW.lifecycle NOT IN ('booked','confirmed','ongoing','delayed','completed','no_show')
 OR NEW.status NOT IN ('scheduled','paid','cancelled') OR typeof(NEW.version)<>'integer' OR NEW.version<1
 OR NOT EXISTS(SELECT 1 FROM staff WHERE id=NEW.staff_id AND owner=NEW.owner))
BEGIN SELECT RAISE(ABORT,'CORE_INTEGRITY:appointment'); END;
--> statement-breakpoint
CREATE TRIGGER core_appointment_version BEFORE UPDATE OF version ON appointments
WHEN typeof(NEW.version)<>'integer' OR NEW.version<1
BEGIN SELECT RAISE(ABORT,'CORE_INTEGRITY:version'); END;
--> statement-breakpoint
CREATE TRIGGER core_staff_insert BEFORE INSERT ON staff
WHEN typeof(NEW.active)<>'integer' OR NEW.active NOT IN (0,1)
BEGIN SELECT RAISE(ABORT,'CORE_INTEGRITY:staff'); END;
--> statement-breakpoint
CREATE TRIGGER core_staff_update BEFORE UPDATE OF active ON staff
WHEN typeof(NEW.active)<>'integer' OR NEW.active NOT IN (0,1)
BEGIN SELECT RAISE(ABORT,'CORE_INTEGRITY:staff'); END;
--> statement-breakpoint
CREATE TRIGGER core_payment_insert BEFORE INSERT ON payment_records
WHEN typeof(NEW.amount)<>'integer' OR NEW.amount=0 OR abs(NEW.amount)>100000000
 OR NEW.method NOT IN ('debit','credit','cash','pix')
 OR NOT EXISTS(SELECT 1 FROM appointments WHERE id=NEW.appointment_id AND owner=NEW.salon_id)
BEGIN SELECT RAISE(ABORT,'CORE_INTEGRITY:payment'); END;
--> statement-breakpoint
CREATE TRIGGER core_payment_update BEFORE UPDATE OF amount,method,appointment_id,salon_id ON payment_records
WHEN typeof(NEW.amount)<>'integer' OR NEW.amount=0 OR abs(NEW.amount)>100000000
 OR NEW.method NOT IN ('debit','credit','cash','pix')
 OR NOT EXISTS(SELECT 1 FROM appointments WHERE id=NEW.appointment_id AND owner=NEW.salon_id)
BEGIN SELECT RAISE(ABORT,'CORE_INTEGRITY:payment'); END;
--> statement-breakpoint
CREATE TRIGGER core_block_insert BEFORE INSERT ON schedule_blocks
WHEN typeof(NEW.start)<>'integer' OR typeof(NEW.end)<>'integer' OR NEW.start<0 OR NEW.end>1440 OR NEW.start>=NEW.end
 OR (NEW.staff_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM staff WHERE id=NEW.staff_id AND owner=NEW.salon_id))
BEGIN SELECT RAISE(ABORT,'CORE_INTEGRITY:block'); END;
--> statement-breakpoint
CREATE TRIGGER core_staff_archive BEFORE UPDATE OF active ON staff
WHEN NEW.active=0 AND OLD.active<>0 AND EXISTS(SELECT 1 FROM appointments WHERE owner=OLD.owner AND staff_id=OLD.id AND status='scheduled' AND lifecycle NOT IN ('completed','no_show'))
BEGIN SELECT RAISE(ABORT,'CORE_INTEGRITY:staff-has-bookings'); END;
--> statement-breakpoint
CREATE TRIGGER core_member_insert BEFORE INSERT ON salon_members
WHEN NEW.role NOT IN ('owner','operator','professional')
 OR (NEW.role='professional' AND (NEW.staff_id IS NULL OR NOT EXISTS(SELECT 1 FROM staff WHERE id=NEW.staff_id AND owner=NEW.salon_id)))
BEGIN SELECT RAISE(ABORT,'CORE_INTEGRITY:member'); END;
--> statement-breakpoint
CREATE TRIGGER core_member_update BEFORE UPDATE OF role,staff_id,salon_id ON salon_members
WHEN NEW.role NOT IN ('owner','operator','professional')
 OR (NEW.role='professional' AND (NEW.staff_id IS NULL OR NOT EXISTS(SELECT 1 FROM staff WHERE id=NEW.staff_id AND owner=NEW.salon_id)))
BEGIN SELECT RAISE(ABORT,'CORE_INTEGRITY:member'); END;
