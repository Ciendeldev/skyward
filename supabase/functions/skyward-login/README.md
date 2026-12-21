# skyward-login

Función de Supabase que permite entrar con un alias en lugar del correo.

- Recibe `POST` con `{ "usuario": "mi_alias", "clave": "…" }` y devuelve `access_token` y `refresh_token`.
- El alias admite letras, números y `_`, de 3 a 32 caracteres.
- Todos los fallos de acceso responden el mismo `401`, para no revelar qué usuarios existen.
- Limita los intentos por alias. Los esquemas están en [`docs/esquema-perfiles.sql`](../../../docs/esquema-perfiles.sql) y [`docs/esquema-nube.sql`](../../../docs/esquema-nube.sql).

La clave de servicio y los secretos se configuran solo en el entorno de Supabase. Ver [`.env.example`](.env.example).
