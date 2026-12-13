interface CampoTexto {
  value?: string;
  disabled?: boolean;
  keyName?: string;
  schema: { get(key: string): number | undefined };
  onChange(value: string, key?: string): void;
}

// Nest serializa esta función para ejecutarla en Swagger UI. Debe ser autocontenida.
function textoMultilinea({ React }: { React: { createElement(tag: string, props: object): unknown } }) {
  return {
    components: {
      JsonSchema_string_textarea({ value, disabled, schema, onChange, keyName }: CampoTexto) {
        return React.createElement('textarea', {
          'aria-label': 'Notas de la versión',
          placeholder: 'Escribe o pega las novedades, una por línea',
          rows: 6,
          maxLength: schema.get('maxLength'),
          value: value ?? '',
          disabled,
          onChange: (event: { target: { value: string } }) => onChange(event.target.value, keyName),
        });
      },
    },
  };
}

export const swaggerOptions = { persistAuthorization: true, plugins: [textoMultilinea] };
