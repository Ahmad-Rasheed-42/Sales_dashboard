from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

def create_pdf(filename):
    c = canvas.Canvas(filename, pagesize=letter)
    
    c.setFont("Helvetica-Bold", 16)
    c.drawString(100, 700, "Assignment 3 - Interactive Data Visualization")
    
    c.setFont("Helvetica", 12)
    
    # Details
    c.drawString(100, 650, "Name: Amy Su")
    c.drawString(100, 630, "Student ID: 2023362")
    
    # Dataset Description
    c.drawString(100, 590, "Dataset Description:")
    c.drawString(120, 570, "The Global Superstore dataset contains over 50,000 records of retail sales,")
    c.drawString(120, 550, "profit, and shipping data across multiple regions, categories, and years.")
    c.drawString(120, 530, "It is used here to analyze the performance of various sub-categories.")
    
    # GitHub Pages Link
    c.drawString(100, 490, "GitHub Pages Deployment URL:")
    c.drawString(120, 470, "https://amysu.github.io/DS351-Assignment-3") # Placeholder
    
    # GitHub Repo Link
    c.drawString(100, 430, "GitHub Repository URL:")
    c.drawString(120, 410, "https://github.com/amysu/DS351-Assignment-3") # Placeholder
    
    c.save()

if __name__ == "__main__":
    create_pdf("A3_2023362.pdf")
    print("PDF generated successfully.")
