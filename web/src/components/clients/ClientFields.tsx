type ClientFieldsProps = {
  name: string;
  email: string;
  phone: string;
  company: string;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onCompanyChange: (value: string) => void;
  creating?: boolean;
};

// Solo campos visuales: cada página conserva su estado y su envío original.
export function ClientFields({
  name, email, phone, company,
  onNameChange, onEmailChange, onPhoneChange, onCompanyChange,
  creating = false,
}: ClientFieldsProps) {
  return (
    <>
      <label>
        {creating ? "Nombre *" : "Nombre"}
        <input
          value={name}
          aria-required="true"
          onChange={(event) => onNameChange(event.target.value)}
          placeholder={creating ? "Ej: Estudio Creativo Sur" : undefined}
        />
      </label>
      <label>
        Email
        <input
          type="email"
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          placeholder={creating ? "contacto@email.com" : undefined}
        />
      </label>
      <label>
        Teléfono
        <input
          value={phone}
          onChange={(event) => onPhoneChange(event.target.value)}
          placeholder={creating ? "+54 11 5555-1234" : undefined}
        />
      </label>
      <label>
        Empresa
        <input
          value={company}
          onChange={(event) => onCompanyChange(event.target.value)}
          placeholder={creating ? "Ej: Estudio Creativo" : undefined}
        />
      </label>
    </>
  );
}
