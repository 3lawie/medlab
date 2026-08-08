import { eq } from 'drizzle-orm'
import { db } from '../db'
import { doctor } from '../db/schema'

export function findDoctorByAuth0Sub(sub: string) {
  return db.query.doctor.findFirst({ where: { auth0Sub: sub } })
}

export function findDoctorById(id: string) {
  return db.query.doctor.findFirst({ where: { id } })
}

export async function insertDoctor(values: { auth0Sub: string; email: string; name: string }) {
  const [row] = await db.insert(doctor).values(values).returning()
  return row
}

export async function completeDoctorOnboarding(
  doctorId: string,
  clinicName: string,
  licenseNo: string | null,
) {
  const [row] = await db
    .update(doctor)
    .set({ clinicName, licenseNo, onboardingComplete: true })
    .where(eq(doctor.id, doctorId))
    .returning()
  return row
}
