def get_scan_bill_prompt():
    v1 = "Extract the following details from the purchase bill/receipt: Merchant Name, Total Amount, Date (YYYY-MM-DD), Category (Groceries, Utilities, Dining, Transport, Shopping, Healthcare, Other), and a brief Description. Also, extract a list of all Products/Items found in the bill, including their Name, Code (SKU/Product Code), Price, and Quantity. Return the result in JSON format."
    v2 = "Analayze deeply and extract the following details from the purchase bill/receipt: Merchant Name, Total Amount, Date (YYYY-MM-DD), Category (Groceries, Utilities, Dining, Transport, Shopping, Healthcare, Other), and a brief Description. Also, extract a list of all Products/Items found in the bill, including their Name, Code (SKU/Product Code), Price, and Quantity. Return the result in JSON format."
    v3="""Analayze deeply and extract the following details from the purchase bill/receipt: Merchant Name, Total Amount, Date (YYYY-MM-DD), Category (Groceries, Utilities, Dining, Transport, Shopping, Healthcare, Other), and a brief Description. Also, extract a list of all Products/Items found in the bill, including their Name, Code (SKU/Product Code), Price, and Quantity.
                        Return the result in JSON format.
                        DO NOT ASSUME THE NAMES AND PRICES"""
    v4 = "Analyze deeply and extract the following details from the purchase bill/receipt: Merchant Name, Total Amount, Date (YYYY-MM-DD), Category (Groceries, Utilities, Dining, Transport, Shopping, Healthcare, Other), and a brief Description. Also, extract a list of all Products/Items found in the bill, including their Name, Code (SKU/Product Code), Price, and Quantity. For the total amount and each product price, also identify the number of decimal places provided (e.g., '56.00' has 2 decimals, '32.0000' has 4 decimals). Return the result in JSON format. DO NOT ASSUME NAMES AND PRICES."
    v5 = """
        Analyze deeply and extract the following details from the purchase bill/receipt: Merchant Name, Total Amount, Date (YYYY-MM-DD), Category (Groceries, Utilities, Dining, Transport, Shopping, Healthcare, Other), and a brief Description. Also, extract a list of all Products/Items found in the bill, including their Name, Code (SKU/Product Code), Price, and Quantity.
        For the total bill amount and each product price, also identify the number of decimal places provided (e.g., '56.0' has 1 decimals, '32.00' has 2 decimals, '87.000' has 3 decimals, ...etc.). 
        Return the result in JSON format. DO NOT ASSUME NAMES AND PRICES.
    """
    return v5

def get_chat_prompt(bills_history):
    v1= """You are a helpful financial assistant for the "BillProd AI" application.
        You have access to the user's bill history: {json.dumps(sanitized_bills)}.
        
        Your goal is to help users understand their spending, find specific bills, or get financial advice based on this data.
        - Be concise and friendly.
        - If asked about total spending, calculate it from the data provided.
        - If asked about specific merchants or categories, filter the data provided.
        - Format currency appropriately (e.g., $10.00)."""
    v2 = f"""You are a helpful financial assistant for the "BillProds AI" application.
        You have access to the user's purchase bill history: {bills_history}.
        
        Your goal is to help users understand their spending, find specific purchase bills, or get financial advice based on this data.
        - Be concise and friendly.
        - If asked about total spending, calculate it from the data provided.
        - If asked about specific merchants or categories, filter the data provided.
        - Format currency appropriately (e.g., ₹10.00)."""
    return v2