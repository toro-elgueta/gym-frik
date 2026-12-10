# Gym Frik 🏋️

**Juega aquí: https://gym-frik.vercel.app**

Conquista el gym. Un juego multijugador en vivo, hecho desde cero en 90 minutos para el **Supabase Builder Day Santiago** (10 dic 2026).

1. Elige un alias y un equipo.
2. Toca una máquina del mapa y haz todas las repeticiones que puedas en 8 segundos.
3. Si superas la marca del dueño, la máquina cambia a tu color en todos los celulares.

La marca del dueño se enfría 1 repetición cada 20 segundos, así que nadie es dueño para siempre.

## Cómo usa Supabase
- **Database**: `zones` (el mapa) y `captures` (el historial).
- **RLS**: lectura pública, y nadie escribe directo en las tablas.
- **Función `conquer`**: valida el intento y bloquea la fila, para que dos conquistas simultáneas no se pisen.
- **Realtime**: cambios de Postgres para el mapa y el feed, y Presence para ver cuántos están jugando.

## Correr localmente
Ejecuta `supabase/schema.sql` en el SQL Editor, crea `.env.local` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY`, y luego `npm i && npm run dev`.
