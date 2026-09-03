import asyncio
import uuid
from datetime import date
from app.database import AsyncSessionLocal
from app.models.user import User, UserProfile, Role, Gender
from app.models.facility import HealthcareFacility, Service
from app.models.doctor import Doctor
from app.models.appointment import Appointment
from app.models.health_record import HealthRecord
from app.models.reminder import MedicineReminder, AppointmentReminder
from app.models.health_info import HealthInformation
from app.models.escalation import ProfessionalEscalation
from app.models.emergency import EmergencyContact
from app.models.live_status import FacilityLiveStatus, DoctorLiveStatus
from app.utils.security import get_password_hash
from sqlalchemy.future import select

async def seed_admin():
    async with AsyncSessionLocal() as db:
        # Check if admin exists
        stmt = select(User).where(User.phone_number == "1111111111")
        result = await db.execute(stmt)
        if result.scalars().first():
            print("Super Admin already exists!")
            return
            
        print("Creating Super Admin...")
        super_admin_pass = get_password_hash("Admin@123")
        super_admin = User(
            id=str(uuid.uuid4()), 
            phone_number="1111111111", 
            email="superadmin@arogyamitra.com", 
            hashed_password=super_admin_pass, 
            role=Role.SUPER_ADMIN
        )
        super_admin_prof = UserProfile(
            id=str(uuid.uuid4()), 
            user_id=super_admin.id, 
            full_name="Super Admin", 
            date_of_birth=date(1985, 1, 1), 
            gender=Gender.OTHER, 
            village_town="HQ", 
            district="Admin", 
            state="System"
        )
        db.add_all([super_admin, super_admin_prof])
        await db.commit()
        print("Super Admin created successfully!")

if __name__ == "__main__":
    asyncio.run(seed_admin())
