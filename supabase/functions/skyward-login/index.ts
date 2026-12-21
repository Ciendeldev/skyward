import { crearLogin, leerConfiguracion } from './login.ts'

// SUPABASE_SERVICE_ROLE_KEY nunca se reenvía al cliente ni se registra.
// Sin SDK: el handler usa los endpoints REST oficiales de Auth y PostgREST.
const configuracion = leerConfiguracion(nombre => Deno.env.get(nombre))
Deno.serve(crearLogin(configuracion))
