import os
import re
import sys
import subprocess
import time

def main():
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    env_path = os.path.join(root_dir, ".env")
    logs_dir = os.path.join(root_dir, "logs")
    os.makedirs(logs_dir, exist_ok=True)
    log_file = os.path.join(logs_dir, "cloudflare_tunnel.log")

    # Clear old log file
    if os.path.exists(log_file):
        try:
            os.remove(log_file)
        except Exception:
            pass

    print("[+] Iniciando tunel de Cloudflare hacia puerto 8001...")
    
    # Check if cloudflared is installed
    use_npx = True
    try:
        # Use shell=True for windows to check command existence
        subprocess.run("where cloudflared", shell=True, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        use_npx = False
    except Exception:
        pass

    if use_npx:
        cmd = ["npx", "--yes", "cloudflared", "tunnel", "--url", "http://127.0.0.1:8001"]
    else:
        cmd = ["cloudflared", "tunnel", "--url", "http://127.0.0.1:8001"]

    # Start the tunnel process
    with open(log_file, "w", encoding="utf-8") as lf:
        proc = subprocess.Popen(cmd, stdout=lf, stderr=lf, creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if sys.platform == "win32" else 0)

    print("[+] Buscando URL publica de Cloudflare...")
    url = None
    url_pattern = re.compile(r"https://[a-zA-Z0-9\-]+\.trycloudflare\.com")

    # Poll log file for URL (up to 30 seconds)
    for _ in range(60):
        if not os.path.exists(log_file):
            time.sleep(0.5)
            continue
        try:
            with open(log_file, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
                match = url_pattern.search(content)
                if match:
                    url = match.group(0)
                    break
        except Exception:
            pass
        time.sleep(0.5)

    if not url:
        print("[ERROR] No se pudo capturar la URL del tunel. El proceso sigue corriendo.")
        print("Revisa logs/cloudflare_tunnel.log")
        # Keep process alive
        try:
            proc.wait()
        except KeyboardInterrupt:
            proc.terminate()
        return

    print(f"\n=================================================================")
    print(f"   [EXITY!] URL detectada: {url}")
    print(f"=================================================================\n")

    # Update .env
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            lines = f.readlines()
        
        updated = False
        new_lines = []
        for line in lines:
            if line.strip().startswith("VIGILOS_PUBLIC_URL="):
                new_lines.append(f"VIGILOS_PUBLIC_URL={url}\n")
                updated = True
            else:
                new_lines.append(line)
        
        if not updated:
            new_lines.append(f"\nVIGILOS_PUBLIC_URL={url}\n")
            
        with open(env_path, "w", encoding="utf-8") as f:
            f.writelines(new_lines)
            
        print("[+] .env actualizado de forma automatica.")
    else:
        print("[WARNING] No se encontro el archivo .env en la raiz.")

    print("\n[ATENCION] Deja esta ventana abierta para mantener el tunel activo.")
    print("Presiona Ctrl+C para detener el tunel.")
    
    # Stream the logs to stdout
    try:
        with open(log_file, "r", encoding="utf-8", errors="ignore") as f:
            f.seek(0, 2) # Go to end
            while proc.poll() is None:
                line = f.readline()
                if not line:
                    time.sleep(0.1)
                    continue
                sys.stdout.write(line)
                sys.stdout.flush()
    except KeyboardInterrupt:
        print("\n[-] Deteniendo tunel de Cloudflare...")
        proc.terminate()
        proc.wait()

if __name__ == "__main__":
    main()
