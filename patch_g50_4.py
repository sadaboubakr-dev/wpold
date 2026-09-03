import sys

with open("src/components/G50.tsx", "r") as f:
    lines = f.readlines()

def get_block(start_marker, end_marker):
    start = -1
    end = -1
    for i, line in enumerate(lines):
        if start_marker in line and start == -1:
            start = i
        if end_marker in line and start != -1 and end == -1:
            end = i
    return start, end

# Let's just find the start of case 1, case 2, case 3, case 4
idx_case1, _ = get_block("case 1:", "case 2:")
idx_case2, _ = get_block("case 2:", "case 3:")
idx_case3, _ = get_block("case 3:", "case 4:")
idx_case4, _ = get_block("case 4:", "case 5:")

print(f"case 1: {idx_case1}, case 2: {idx_case2}, case 3: {idx_case3}, case 4: {idx_case4}")

