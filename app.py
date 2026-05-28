from flask import Flask, render_template, request, jsonify, session, redirect, url_for
import pymysql
import pymysql.cursors
import pymysql.err

app = Flask(__name__)
# Llave secreta necesaria para usar variables de sesión
app.secret_key = 'tu_clave_secreta_super_segura' 

# ==========================================
# CONFIGURACIÓN DE BASE DE DATOS
# ==========================================
# Cambia estos valores por los de tu servidor MySQL (ej. XAMPP, Workbench)
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': 'Pelusa12!', # Tu contraseña de MySQL
    'database': 'EXPERT', # El nombre de tu base de datos
    'charset': 'utf8mb4',
    'cursorclass': pymysql.cursors.DictCursor
}

def get_db_connection():
    return pymysql.connect(**DB_CONFIG)

# ==========================================
# RUTAS DE PÁGINAS (VISTAS - HTML)
# ==========================================

@app.route('/')
@app.route('/inicio')
def inicio():
    return render_template('inicio.html')

@app.route('/nosotros')
def nosotros():
    return render_template('nosotros.html')

@app.route('/contacto')
def contacto():
    return render_template('contacto.html')

@app.route('/login')
def login():
    if 'user_id' in session:
        # Redirigir si ya tiene sesión iniciada
        if session.get('tipo_usuario') == 'asesor':
            return redirect(url_for('asesor_dashboard'))
        else:
            return redirect(url_for('asesorado_dashboard'))
    return render_template('login.html')


@app.route('/integrarse')
def integrarse():
    return render_template('integrarse.html')

@app.route('/registro_asesorado')
def registro_asesorado():
    return render_template('registro_asesorado.html')

@app.route('/registro_asesor')
def registro_asesor():
    return render_template('registro_asesor.html')

# --- Rutas Protegidas (Requieren Sesión) ---

@app.route('/asesor_dashboard')
def asesor_dashboard():
    if 'user_id' not in session or session.get('tipo_usuario') != 'asesor':
        return redirect(url_for('login'))
    return render_template('asesor.html')

@app.route('/asesor_disponibilidad')
def asesor_disponibilidad():
    if 'user_id' not in session or session.get('tipo_usuario') != 'asesor':
        return redirect(url_for('login'))
    return render_template('disponibilidad.html')

@app.route('/asesorado_dashboard')
def asesorado_dashboard():
    if 'user_id' not in session or session.get('tipo_usuario') != 'asesorado':
        return redirect(url_for('login'))
    return render_template('asesorado.html')

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))


# ==========================================
# RUTAS API (ENDPOINTS PARA FETCH DESDE JS)
# ==========================================

@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.get_json()
    identificador = data.get('identificador')
    contrasenia = data.get('contrasenia')

    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            # Intento 1: Buscar si es un Asesorado
            cursor.callproc('Login_Asesorado', (identificador, contrasenia))
            user = cursor.fetchone()
            
            if user:
                session['user_id'] = user['id_asesorado']
                session['tipo_usuario'] = 'asesorado'
                session['nombre'] = user['nombre'] # <-- ¡AQUÍ GUARDAMOS EL NOMBRE!
                return jsonify({"success": True, "redirect": url_for('asesorado_dashboard')})
            
            # Intento 2: Si no fue asesorado, buscar si es un Asesor
            cursor.callproc('Login_Asesor', (identificador, contrasenia))
            user = cursor.fetchone()
            
            if user:
                session['user_id'] = user['id_asesor']
                session['tipo_usuario'] = 'asesor'
                session['nombre'] = user['nombre'] # <-- ¡Y AQUÍ TAMBIÉN!
                return jsonify({"success": True, "redirect": url_for('asesor_dashboard')})
            
            return jsonify({"success": False, "message": "Credenciales incorrectas o usuario inactivo."}), 401

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()
        
@app.route('/api/registro/asesorado', methods=['POST'])
def api_registro_asesorado():
    data = request.get_json()
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.callproc('Registrar_Asesorado', (
                data['nombre'], data['email'], data['usuario'], data['contrasenia']
            ))
        conn.commit()
        return jsonify({"success": True, "message": "Asesorado registrado con éxito."})
    except pymysql.err.IntegrityError as e:
        if e.args[0] == 1062: # Código de error estándar para registros duplicados (UNIQUE)
            return jsonify({"success": False, "message": "El nombre de usuario o correo electrónico ya se encuentra registrado."}), 400
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

@app.route('/api/registro/asesor', methods=['POST'])
def api_registro_asesor():
    data = request.get_json()
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            # 1. Registrar al asesor
            cursor.callproc('Registrar_Asesor', (
                data['nombre'], data['email'], data['usuario'], data['tarifa'], data['contrasenia']
            ))
            
            # 2. Obtener el ID del asesor recién creado
            cursor.execute("SELECT id_asesor FROM ASESOR WHERE email = %s", (data['email'],))
            nuevo_asesor = cursor.fetchone()
            
            # 3. Insertar sus temas de dominio en la tabla 'repertorio'
            if nuevo_asesor and 'temas' in data:
                for id_tema in data['temas']:
                    cursor.execute(
                        "INSERT INTO repertorio (id_asesor, id_tema) VALUES (%s, %s)", 
                        (nuevo_asesor['id_asesor'], id_tema)
                    )
        conn.commit()
        return jsonify({"success": True, "message": "Asesor registrado con éxito."})
    except pymysql.err.IntegrityError as e:
        if e.args[0] == 1062:
            return jsonify({"success": False, "message": "El nombre de usuario o correo electrónico ya está registrado."}), 400
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

@app.route('/api/public/asesores/<int:id_asesor>/temas', methods=['GET'])
def api_temas_por_asesor(id_asesor):
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.callproc('sp_obtener_temas_asesor', (id_asesor,))
            temas = cursor.fetchall()
        return jsonify({"success": True, "data": temas})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

@app.route('/api/public/asesores/<int:id_asesor>/horarios', methods=['GET'])
def api_horarios_por_asesor(id_asesor):
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.callproc('sp_obtener_horarios', (id_asesor,))
            horarios = cursor.fetchall()
            # Asegurarse de que timedelta sea serializable si PyMySQL lo devuelve así
            for h in horarios:
                h['hora_inicio'] = str(h['hora_inicio'])
                h['hora_fin'] = str(h['hora_fin'])
        return jsonify({"success": True, "data": horarios})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

# 2. Gestión de Asesorías

@app.route('/api/asesorado/asesorias', methods=['GET'])
def api_obtener_asesorias_asesorado():
    if 'user_id' not in session or session.get('tipo_usuario') != 'asesorado':
        return jsonify({"error": "No autorizado"}), 403

    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.callproc('sp_obtener_asesorias_asesorado', (session['user_id'],))
            asesorias = cursor.fetchall()
        return jsonify({"success": True, "data": asesorias})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

@app.route('/api/asesorias/solicitar', methods=['POST'])
def api_solicitar_asesoria():
    if 'user_id' not in session or session.get('tipo_usuario') != 'asesorado':
        return jsonify({"error": "No autorizado"}), 403

    data = request.get_json()
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            # Ahora enviamos 4 parámetros incorporando la fecha proveniente del HTML
            cursor.callproc('Solicitar_Asesoria', (
                session['user_id'], data['id_asesor'], data['id_tema'], data['fecha_hora']
            ))
        conn.commit()
        return jsonify({"success": True, "message": "Asesoría solicitada con éxito."})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

@app.route('/api/asesor/pendientes', methods=['GET'])
def api_obtener_pendientes():
    if 'user_id' not in session or session.get('tipo_usuario') != 'asesor':
        return jsonify({"error": "No autorizado"}), 403

    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.callproc('sp_obtener_pendientes', (session['user_id'],))
            pendientes = cursor.fetchall()
        return jsonify({"success": True, "data": pendientes})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

@app.route('/api/asesor/historial', methods=['GET'])
def api_obtener_historial():
    if 'user_id' not in session or session.get('tipo_usuario') != 'asesor':
        return jsonify({"error": "No autorizado"}), 403

    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.callproc('sp_obtener_historial', (session['user_id'],))
            historial = cursor.fetchall()
        return jsonify({"success": True, "data": historial})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

@app.route('/api/asesorias/aceptar/<int:id_asesoria>', methods=['POST'])
def api_aceptar_asesoria(id_asesoria):
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.callproc('sp_aceptar_asesoria', (id_asesoria,))
        conn.commit()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

@app.route('/api/asesorias/cancelar/<int:id_asesoria>', methods=['POST'])
def api_cancelar_asesoria(id_asesoria):
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.callproc('sp_eliminar_asesoria', (id_asesoria,))
        conn.commit()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

# 3. Horarios y Configuración
@app.route('/api/asesor/tarifa', methods=['GET', 'POST'])
def api_tarifa():
    if 'user_id' not in session or session.get('tipo_usuario') != 'asesor':
        return jsonify({"error": "No autorizado"}), 403
    
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            if request.method == 'GET':
                cursor.callproc('sp_obtener_configuracion', (session['user_id'],))
                data = cursor.fetchone()
                return jsonify({"success": True, "tarifa": data['tarifa'] if data else 0})
            
            elif request.method == 'POST':
                data = request.get_json()
                cursor.callproc('sp_actualizar_tarifa', (session['user_id'], data['nueva_tarifa']))
                conn.commit()
                return jsonify({"success": True, "message": "Tarifa actualizada."})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

@app.route('/api/asesor/horarios', methods=['GET', 'POST'])
def api_horarios():
    if 'user_id' not in session or session.get('tipo_usuario') != 'asesor':
        return jsonify({"error": "No autorizado"}), 403

    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            if request.method == 'GET':
                cursor.callproc('sp_obtener_horarios', (session['user_id'],))
                horarios = cursor.fetchall()
                # PyMySQL datetime.timedelta issues workaround para JSON serialization
                for h in horarios:
                    if 'hora_inicio' in h and hasattr(h['hora_inicio'], 'seconds'):
                         # Este bloque no se ejecutará si devuelves TIME_FORMAT desde SQL (como ya lo haces en tu SP), 
                         # pero es una capa extra de seguridad.
                         pass
                return jsonify({"success": True, "data": horarios})
            
            elif request.method == 'POST':
                data = request.get_json()
                cursor.callproc('sp_agregar_horario', (
                    session['user_id'], data['dia'], data['hora_inicio'], data['hora_fin']
                ))
                conn.commit()
                return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

@app.route('/api/asesor/horarios/<int:id_horario>', methods=['DELETE'])
def api_eliminar_horario(id_horario):
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.callproc('sp_eliminar_horario', (id_horario,))
        conn.commit()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

# ==========================================
# ENDPOINTS PARA LLENADO DINÁMICO (PF02 / PF01)
# ==========================================

@app.route('/api/public/asesores', methods=['GET'])
def api_public_asesores():
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.callproc('sp_listar_asesores')
            asesores = cursor.fetchall()
        return jsonify({"success": True, "data": asesores})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()

@app.route('/api/public/temas', methods=['GET'])
def api_public_temas():
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.callproc('sp_listar_todos_temas')
            temas = cursor.fetchall()
        return jsonify({"success": True, "data": temas})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        conn.close()


if __name__ == '__main__':
    # debug=True recargará el servidor automáticamente si haces cambios en app.py
    app.run(debug=True, port=5000)