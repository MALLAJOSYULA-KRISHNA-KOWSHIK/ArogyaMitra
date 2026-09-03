import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import engine, AsyncSessionLocal, Base
from app.models.user import User, UserProfile, Role, Gender
from app.models.facility import HealthcareFacility, Service
from app.models.doctor import Doctor
from app.models.health_info import HealthInformation
from app.models.live_status import FacilityLiveStatus, DoctorLiveStatus
from app.utils.security import get_password_hash
from datetime import date, datetime, timedelta
import uuid

async def seed():
    async with AsyncSessionLocal() as db:
        # Create Demo Users
        admin_pass = get_password_hash("Demo@123")
        patient_pass = get_password_hash("Demo@123")
        
        # Create Facilities
        hospital = HealthcareFacility(
            id=str(uuid.uuid4()),
            name="District General Hospital",
            type="Hospital",
            address="Main Road, Near Bus Stand",
            city="Vizianagaram",
            district="Vizianagaram",
            state="Andhra Pradesh",
            latitude=18.1067,
            longitude=83.3956,
            is_24_7=True,
            has_emergency=True,
            source="DEMO"
        )

        # Admin
        admin = User(id=str(uuid.uuid4()), phone_number="9999999999", email="admin@example.com", hashed_password=admin_pass, role=Role.ADMIN, managed_facility_id=hospital.id)
        admin_prof = UserProfile(id=str(uuid.uuid4()), user_id=admin.id, full_name="System Admin", date_of_birth=date(1980, 1, 1), gender=Gender.OTHER, village_town="City", district="Dist", state="State")
        
        # Patient
        patient = User(id=str(uuid.uuid4()), phone_number="8888888888", email="patient@example.com", hashed_password=patient_pass, role=Role.PATIENT)
        patient_prof = UserProfile(id=str(uuid.uuid4()), user_id=patient.id, full_name="Raju Demo", date_of_birth=date(1990, 5, 12), gender=Gender.MALE, village_town="Rampur", district="Vizianagaram", state="Andhra Pradesh")
        
        db.add_all([admin, admin_prof, patient, patient_prof])
        
        # Super Admin (System-level admin for Admin Dashboard)
        super_admin_pass = get_password_hash("Admin@123")
        super_admin = User(id=str(uuid.uuid4()), phone_number="1111111111", email="superadmin@arogyamitra.com", hashed_password=super_admin_pass, role=Role.SUPER_ADMIN)
        super_admin_prof = UserProfile(id=str(uuid.uuid4()), user_id=super_admin.id, full_name="Super Admin", date_of_birth=date(1985, 1, 1), gender=Gender.OTHER, village_town="HQ", district="Admin", state="System")
        db.add_all([super_admin, super_admin_prof])
        
        phc = HealthcareFacility(
            id=str(uuid.uuid4()),
            name="Rampur Primary Health Centre",
            type="Primary Health Centre",
            address="Village Center",
            city="Rampur",
            district="Vizianagaram",
            state="Andhra Pradesh",
            latitude=18.1200,
            longitude=83.4000,
            is_24_7=False,
            has_emergency=False,
            opening_hours="09:00 AM - 05:00 PM",
            source="DEMO"
        )
        
        db.add_all([hospital, phc])
        
        # Create Doctors
        dr1 = Doctor(
            id=str(uuid.uuid4()),
            facility_id=hospital.id,
            name="Dr. Ravi Kumar",
            specialization="Cardiology",
            experience_years=15,
            languages="English, Hindi, Telugu"
        )
        dr2 = Doctor(
            id=str(uuid.uuid4()),
            facility_id=hospital.id,
            name="Dr. Anjali",
            specialization="Emergency Medicine",
            experience_years=8,
            languages="English, Telugu"
        )
        db.add_all([dr1, dr2])

        # Create Live Statuses
        now = datetime.utcnow()
        
        # Hospital is LIVE and has emergency
        hosp_status = FacilityLiveStatus(
            id=str(uuid.uuid4()),
            facility_id=hospital.id,
            emergency_status="OPEN",
            cardiology_status="AVAILABLE",
            icu_available=True,
            ambulance_available=True,
            last_updated=now - timedelta(seconds=42) # Live
        )
        
        # PHC is stale
        phc_status = FacilityLiveStatus(
            id=str(uuid.uuid4()),
            facility_id=phc.id,
            emergency_status="CLOSED",
            cardiology_status="UNAVAILABLE",
            icu_available=False,
            ambulance_available=False,
            last_updated=now - timedelta(minutes=25) # Stale
        )
        
        dr1_status = DoctorLiveStatus(
            id=str(uuid.uuid4()),
            doctor_id=dr1.id,
            status="ON_DUTY",
            department="Cardiology",
            last_updated=now - timedelta(seconds=42)
        )
        
        db.add_all([hosp_status, phc_status, dr1_status])
        
        # Create Health Info
        info1 = HealthInformation(
            id=str(uuid.uuid4()),
            category="Fever",
            title="Understanding Fever",
            description="A fever is a temporary increase in your body temperature, often due to an illness.",
            symptoms="Sweating, chills, shivering, headache, muscle aches, loss of appetite, irritability, dehydration, general weakness.",
            general_precautions="Drink plenty of fluids, rest, stay cool.",
            when_to_seek_care="If temperature is 103 F (39.4 C) or higher, or lasts more than 3 days.",
            emergency_warning_signs="Severe headache, stiff neck, shortness of breath, confusion, seizures."
        )
        db.add(info1)
        
        await db.commit()
        print("Database seeded successfully with demo data.")

if __name__ == "__main__":
    asyncio.run(seed())
