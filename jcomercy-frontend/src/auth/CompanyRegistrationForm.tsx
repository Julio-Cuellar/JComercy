import { useId, useState, type FormEvent } from 'react'
import { ApiError, NetworkError } from '../api/http'
import type { CompanyOnboardingRequest, CreateCompanyRequest } from '../api/types'

type FormValues = Omit<CreateCompanyRequest, 'fiscalAddress'> & CreateCompanyRequest['fiscalAddress']

const emptyValues: FormValues = {
  legalName: '', tradeName: '', rfc: '', taxRegime: '', incorporationDate: '', phone: '', email: '',
  website: '', logoUrl: '', calle: '', numeroExterior: '', numeroInterior: '', colonia: '',
  codigoPostal: '', municipioAlcaldia: '', estado: '', pais: 'México',
}

interface CompanyRegistrationFormProps {
  createCompany: (request: CompanyOnboardingRequest) => Promise<void>
  onCancel: () => void
  onCreated: () => void
}

export function CompanyRegistrationForm({ createCompany, onCancel, onCreated }: CompanyRegistrationFormProps) {
  const id = useId()
  const [values, setValues] = useState(emptyValues)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [hasOwnWarehouse, setHasOwnWarehouse] = useState(false)

  function update(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setError('')
  }

  function field(fieldName: keyof FormValues, label: string, type = 'text', wide = false, optional = false) {
    const fieldId = `${id}-${fieldName}`
    return (
      <div className={`auth-field${wide ? ' company-registration-wide' : ''}`} key={fieldName}>
        <label htmlFor={fieldId}>{label}{optional && <span className="company-optional"> (opcional)</span>}</label>
        <input
          autoComplete={fieldName === 'email' ? 'email' : fieldName === 'phone' ? 'tel' : undefined}
          id={fieldId}
          maxLength={fieldName === 'rfc' ? 13 : undefined}
          minLength={fieldName === 'rfc' ? 12 : undefined}
          name={fieldName}
          onChange={(event) => update(fieldName, event.target.value)}
          required={!optional}
          type={type}
          value={values[fieldName]}
        />
      </div>
    )
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    setLoading(true)
    setError('')
    const { calle, numeroExterior, numeroInterior, colonia, codigoPostal, municipioAlcaldia, estado, pais, ...company } = values
    try {
      const fiscalAddress = {
          calle: calle.trim(), numeroExterior: numeroExterior.trim(), numeroInterior: numeroInterior?.trim() || undefined,
          colonia: colonia.trim(), codigoPostal: codigoPostal.trim(), municipioAlcaldia: municipioAlcaldia.trim(),
          estado: estado.trim(), pais: pais.trim(),
      }
      const companyDetails = {
        ...company,
        legalName: company.legalName.trim(),
        tradeName: company.tradeName.trim(),
        rfc: company.rfc.trim().toUpperCase(),
        fiscalAddress,
      }
      await createCompany({
        company: companyDetails,
        headOffice: { name: companyDetails.tradeName, phoneNumber: companyDetails.phone.trim(), address: fiscalAddress },
        hasOwnWarehouse,
      })
      onCreated()
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 409) {
        setError('Ya existe una empresa con ese RFC. Revisa el dato para continuar.')
      } else if (failure instanceof ApiError && failure.status === 400) {
        setError('Revisa los datos fiscales y completa los campos obligatorios.')
      } else if (failure instanceof NetworkError) {
        setError('No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.')
      } else {
        setError('No pudimos crear la empresa. Revisa los datos e inténtalo de nuevo.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="company-registration">
      <h2>Registra tu empresa</h2>
      <p className="auth-intro">Completa los datos del negocio para comenzar a organizar tu operación.</p>
      <form className="auth-form company-registration-form" onSubmit={submit}>
        <h3 className="company-registration-section">Datos de la empresa</h3>
        {field('tradeName', 'Nombre comercial')}
        {field('legalName', 'Razón social')}
        {field('rfc', 'RFC')}
        {field('taxRegime', 'Régimen fiscal')}
        {field('incorporationDate', 'Fecha de constitución', 'date')}
        {field('phone', 'Teléfono', 'tel')}
        {field('email', 'Correo de la empresa', 'email')}
        {field('website', 'Sitio web', 'url', false, true)}
        <h3 className="company-registration-section">Domicilio de la matriz</h3>
        <p className="company-registration-wide">Este domicilio y teléfono se guardarán también para la matriz.</p>
        {field('calle', 'Calle')}
        {field('numeroExterior', 'Número exterior')}
        {field('numeroInterior', 'Número interior', 'text', false, true)}
        {field('colonia', 'Colonia')}
        {field('codigoPostal', 'Código postal')}
        {field('municipioAlcaldia', 'Municipio o alcaldía')}
        {field('estado', 'Estado')}
        {field('pais', 'País')}
        <label className="company-registration-wide company-warehouse-choice">
          <input checked={hasOwnWarehouse} onChange={(event) => setHasOwnWarehouse(event.target.checked)} type="checkbox" />
          <span>Esta matriz cuenta con almacén propio</span>
        </label>
        {error && <p className="inline-error auth-request-error company-registration-wide" role="alert">{error}</p>}
        <button className="button button-primary auth-submit company-registration-wide" disabled={loading} type="submit">
          {loading ? <><span aria-hidden="true" className="loading-dot" />Creando empresa…</> : 'Crear empresa'}
        </button>
      </form>
      <button className="auth-link auth-back" disabled={loading} onClick={onCancel} type="button">Volver</button>
    </div>
  )
}
