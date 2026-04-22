import sys
import importlib.metadata

def check_deps():
    deps = ["fastapi", "uvicorn", "starlette", "python-multipart"]
    all_installed = True
    print("Checking dependencies...")
    for dep in deps:
        try:
            version = importlib.metadata.version(dep)
            print(f"✅ {dep} is installed (version: {version})")
        except importlib.metadata.PackageNotFoundError:
            print(f"❌ {dep} is NOT installed")
            all_installed = False
    
    if all_installed:
        print("\nAll required dependencies are installed.")
    else:
        print("\nSome dependencies are missing. Please install them using pip.")
        sys.exit(1)

if __name__ == "__main__":
    check_deps()
