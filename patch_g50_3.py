with open("src/components/G50.tsx", "r") as f:
    content = f.read()

# Using standard replace instead of regex to avoid bad escape
# Since I failed with regex, let's just do it directly.
